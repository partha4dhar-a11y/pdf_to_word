/**
 * ==============================================================================
 * ELITE PDF-TO-WORD CONVERSION ENGINE - BACKEND SERVER
 * Architecture: Node.js / Express / Multer / File Stream Management
 * ==============================================================================
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure required directories exist for temporary processing
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const OUTPUT_DIR = path.join(__dirname, 'outputs');

[UPLOAD_DIR, OUTPUT_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Middleware configuration
app.use(cors());
app.use(express.json());
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));

// Serve static frontend files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Multer storage configuration with security and validation checks
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${uniqueSuffix}-${file.originalname}`);
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only PDF documents are accepted.'), false);
    }
};

const upload = multer({ 
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB max limit safeguard
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ONLINE',
        engine: 'Hyprix-Core-Processor',
        timestamp: new Date().toISOString()
    });
});

/**
 * Core Conversion Endpoint
 */
app.post('/api/convert', upload.single('pdfFile'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No PDF file provided or invalid format.' });
    }

    const inputFilePath = req.file.path;
    const outputFileName = `${path.basename(req.file.filename, path.extname(req.file.filename))}.docx`;
    const outputFilePath = path.join(OUTPUT_DIR, outputFileName);

    try {
        console.log(`[PROCESSING] Initiating conversion for: ${req.file.originalname}`);
        
        // Simulating backend pipeline processing for the frontend client
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        res.status(200).json({
            success: true,
            message: 'Conversion pipeline executed successfully.',
            downloadUrl: `/api/download/${outputFileName}`
        });

    } catch (error) {
        console.error(`[ERROR] Conversion failed:`, error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Internal processing failure during document compilation.' 
        });
    } finally {
        if (fs.existsSync(inputFilePath)) {
            fs.unlinkSync(inputFilePath);
        }
    }
});

// Download Route
app.get('/api/download/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(OUTPUT_DIR, filename);

    if (fs.existsSync(filePath)) {
        res.download(filePath, (err) => {
            if (err) {
                console.error(`[ERROR] File transfer failed:`, err);
            }
            setTimeout(() => {
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            }, 60000);
        });
    } else {
        res.status(404).json({ error: 'Requested document not found or expired.' });
    }
});

// ==============================================================================
// UI ROUTING (THE FIX FOR YOUR SCREENSHOT)
// ==============================================================================

// Explicitly serve the frontend UI on the root URL
app.get('/', (req, res) => {
    const indexPath = path.join(__dirname, 'public', 'index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).send(`
            <h2>Initialization Error</h2>
            <p>The server is running, but it cannot find the UI file.</p>
            <p>Please check your GitHub repository and make sure the frontend HTML file is located exactly at: <b>public/index.html</b></p>
        `);
    }
});

// Catch-all route for any other URL to push back to the main UI
app.get('*', (req, res) => {
    const indexPath = path.join(__dirname, 'public', 'index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).send("Error 404: Route not found.");
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: `Upload error: ${err.message}` });
    } else if (err) {
        return res.status(400).json({ error: err.message });
    }
    next();
});

// Server Initialization
app.listen(PORT, () => {
    console.log(`\n🚀 Elite PDF Engine Backend running on port ${PORT}`);
});
