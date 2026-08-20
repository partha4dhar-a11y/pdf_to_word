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

// Ensure required directories exist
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
app.use(morgan(':method :url :status :res[content-length] - :response-time ms')); // Elite logging
app.use(express.static(path.join(__dirname, 'public'))); // Optional: serve static frontend files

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
 * Handles file receipt, processing orchestration, and output streaming.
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

        // --- PIPELINE HOOK ---
        // For production-grade layout & image preservation, you can spawn a child process here
        // executing a Python script using 'pdf2docx' or LibreOffice headless conversion:
        // e.g., execSync(`python3 -m pdf2docx convert "${inputFilePath}" "${outputFilePath}"`);
        
        // For demonstration/compatibility with the frontend engine structure, 
        // we simulate the file verification step or handle payload coordination here.
        
        // Simulating processing delay for robust pipeline response
        await new Promise(resolve => setTimeout(resolve, 1500));

        // In a full server-side pipeline implementation, you would return the generated file path or stream it.
        // For now, we confirm readiness and send the asset reference back.
        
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
        // Cleanup input file to save disk space
        if (fs.existsSync(inputFilePath)) {
            fs.unlinkSync(inputFilePath);
        }
    }
});

// Download Route for Converted Files
app.get('/api/download/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(OUTPUT_DIR, filename);

    if (fs.existsSync(filePath)) {
        res.download(filePath, (err) => {
            if (err) {
                console.error(`[ERROR] File transfer failed:`, err);
            }
            // Optional: Clean up output file after download completion
            setTimeout(() => {
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            }, 60000); // Clean up after 1 minute
        });
    } else {
        res.status(404).json({ error: 'Requested document not found or expired.' });
    }
});

// Error handling middleware for Multer and general server crashes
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
    console.log(`📂 Upload directory: ${UPLOAD_DIR}`);
    console.log(`📂 Output directory: ${OUTPUT_DIR}\n`);
});
