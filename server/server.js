const express = require('express');
const crypto = require('crypto');
const bodyParser = require('body-parser');
const multer = require('multer');
const mime = require('mime-types');
const fs = require('fs');
const path = require('path');
const supabase = require('./supabase');

const app = express();
const PORT = 3000;

// Create uploads directory if it doesn't exist
const uploadsDir = './uploads';
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5 // Maximum 5 files per request
  },
  fileFilter: function (req, file, cb) {
    // Allow images, videos, audio, and documents
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|webm|mp3|wav|ogg|m4a|pdf|txt|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    
    // Check mimetype or extension (some text files may not have proper mime type)
    const isAllowedMimeType = allowedTypes.test(file.mimetype) || 
                             file.mimetype.startsWith('image/') || 
                             file.mimetype.startsWith('video/') || 
                             file.mimetype.startsWith('audio/') || 
                             file.mimetype.includes('text') || 
                             file.mimetype.includes('pdf') || 
                             file.mimetype.includes('document');
    
    if (extname || isAllowedMimeType) {
      return cb(null, true);
    } else {
      cb(new Error('Only images, videos, audio files, and documents are allowed'));
    }
  }
});

// Enable CORS for client connections
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files from uploads directory
app.use('/uploads', express.static(uploadsDir));

// Block class for the blockchain
class Block {
  constructor(index, timestamp, data, previousHash) {
    this.index = index;
    this.timestamp = timestamp;
    this.data = data;
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
  }

  // Calculate SHA256 hash of the block
  calculateHash() {
    return crypto.createHash('sha256')
      .update(this.index + this.timestamp + JSON.stringify(this.data) + this.previousHash)
      .digest('hex');
  }
}

// Load blockchain from Supabase
async function loadBlockchain() {
  try {
    const { data, error } = await supabase
      .from('blocks')
      .select('*')
      .order('block_index', { ascending: true });

    if (error) throw error;

    if (data.length === 0) {
      // Create and save genesis block
      const genesisBlock = new Block(0, Date.now(), 'Genesis Block', '0');
      await saveBlock(genesisBlock);
      return [genesisBlock];
    }

    // Convert database records back to block format
    return data.map(record => {
      let blockData = record.data;
      if (typeof blockData === 'string') {
        try {
          blockData = JSON.parse(blockData);
        } catch (e) {
          // Keep as string if not valid JSON
        }
      }
      
      return {
        index: record.block_index,
        timestamp: record.timestamp,
        data: blockData,
        previousHash: record.previous_hash,
        hash: record.hash
      };
    });
  } catch (error) {
    console.error('Error loading blockchain:', error);
    throw error;
  }
}

// Save a single block to Supabase
async function saveBlock(block) {
  try {
    const { data, error } = await supabase
      .from('blocks')
      .insert([
        {
          block_index: block.index,
          timestamp: block.timestamp,
          data: typeof block.data === 'object' ? JSON.stringify(block.data) : block.data,
          previous_hash: block.previousHash,
          hash: block.hash
        }
      ]);

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error saving block:', error);
    throw error;
  }
}

// Get the latest block from database
async function getLatestBlock() {
  try {
    const { data, error } = await supabase
      .from('blocks')
      .select('*')
      .order('block_index', { ascending: false })
      .limit(1);

    if (error) throw error;

    if (data.length === 0) {
      return null;
    }

    let blockData = data[0].data;
    if (typeof blockData === 'string') {
      try {
        blockData = JSON.parse(blockData);
      } catch (e) {
        // Keep as string if not valid JSON
      }
    }
    
    return {
      index: data[0].block_index,
      timestamp: data[0].timestamp,
      data: blockData,
      previousHash: data[0].previous_hash,
      hash: data[0].hash
    };
  } catch (error) {
    console.error('Error getting latest block:', error);
    throw error;
  }
}

// Save media files associated with a block
async function saveMediaFiles(blockId, files) {
  try {
    const mediaEntries = [];
    
    for (const file of files) {
      const fileType = getFileType(file.mimetype);
      const fileUrl = `/uploads/${file.filename}`;
      
      // For small files, encode as base64 for blockchain immutability
      let fileData = null;
      if (file.size < 1024 * 1024) { // Files smaller than 1MB
        const fileBuffer = fs.readFileSync(file.path);
        fileData = fileBuffer.toString('base64');
      }
      
      mediaEntries.push({
        block_id: blockId,
        file_name: file.originalname,
        file_type: fileType,
        mime_type: file.mimetype,
        file_size: file.size,
        file_url: fileUrl,
        file_data: fileData
      });
    }
    
    const { data, error } = await supabase
      .from('report_media')
      .insert(mediaEntries);
      
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error saving media files:', error);
    throw error;
  }
}

// Get media files for a block
async function getMediaForBlock(blockId) {
  try {
    const { data, error } = await supabase
      .from('report_media')
      .select('*')
      .eq('block_id', blockId);
      
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting media for block:', error);
    throw error;
  }
}

// Get location data for a specific block
async function getLocationForBlock(blockId) {
  try {
    const { data, error } = await supabase
      .from('report_locations')
      .select('*')
      .eq('block_id', blockId)
      .single();
      
    if (error) {
      if (error.code === 'PGRST116') {
        // No location data found, return null
        return null;
      }
      throw error;
    }
    return data;
  } catch (error) {
    console.error('Error getting location for block:', error);
    return null; // Return null if no location data instead of throwing
  }
}

// Determine file type from mime type
function getFileType(mimeType) {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'document';
}

// Convert file to base64 for small files (blockchain immutability)
function fileToBase64(filePath) {
  try {
    const file = fs.readFileSync(filePath);
    return file.toString('base64');
  } catch (error) {
    console.error('Error converting file to base64:', error);
    return null;
  }
}

// Helper function to recreate hash using the same method as Block class
function calculateBlockHash(index, timestamp, data, previousHash) {
  return crypto.createHash('sha256')
    .update(index + timestamp + JSON.stringify(data) + previousHash)
    .digest('hex');
}

// Validate blockchain integrity
function isChainValid(chain) {
  console.log(`Validating blockchain with ${chain.length} blocks...`);
  
  for (let i = 0; i < chain.length; i++) {
    const currentBlock = chain[i];
    
    // Validate each block's hash
    const expectedHash = calculateBlockHash(
      currentBlock.index,
      currentBlock.timestamp,
      currentBlock.data,
      currentBlock.previousHash
    );
    
    if (currentBlock.hash !== expectedHash) {
      console.log(`Block ${i} hash validation failed:`, {
        index: currentBlock.index,
        timestamp: currentBlock.timestamp,
        data: currentBlock.data,
        previousHash: currentBlock.previousHash,
        storedHash: currentBlock.hash,
        calculatedHash: expectedHash,
        dataType: typeof currentBlock.data,
        dataStringified: JSON.stringify(currentBlock.data)
      });
      return false;
    }
    
    // Check previous hash linkage (skip for genesis block)
    if (i > 0) {
      const previousBlock = chain[i - 1];
      if (currentBlock.previousHash !== previousBlock.hash) {
        console.log(`Block ${i} previous hash mismatch:`, {
          currentPrevious: currentBlock.previousHash,
          actualPrevious: previousBlock.hash
        });
        return false;
      }
    }
    
    console.log(`Block ${i} validated successfully`);
  }
  
  console.log('Blockchain validation completed successfully');
  return true;
}

// Fix blockchain integrity by recalculating hashes
async function fixBlockchainIntegrity() {
  try {
    console.log('Starting blockchain integrity fix...');
    const blockchain = await loadBlockchain();
    
    for (let i = 0; i < blockchain.length; i++) {
      const block = blockchain[i];
      const correctHash = calculateBlockHash(
        block.index,
        block.timestamp,
        block.data,
        block.previousHash
      );
      
      if (block.hash !== correctHash) {
        console.log(`Fixing block ${i} hash: ${block.hash} -> ${correctHash}`);
        
        // Update the hash in the database
        const { error } = await supabase
          .from('blocks')
          .update({ hash: correctHash })
          .eq('block_index', block.index);
          
        if (error) {
          console.error(`Error updating block ${i}:`, error);
          return false;
        }
        
        // Update subsequent blocks' previousHash if needed
        if (i < blockchain.length - 1) {
          const nextBlock = blockchain[i + 1];
          if (nextBlock.previousHash === block.hash) {
            console.log(`Updating block ${i + 1} previousHash to: ${correctHash}`);
            const { error: nextError } = await supabase
              .from('blocks')
              .update({ previous_hash: correctHash })
              .eq('block_index', nextBlock.index);
              
            if (nextError) {
              console.error(`Error updating next block ${i + 1}:`, nextError);
              return false;
            }
          }
        }
      }
    }
    
    console.log('Blockchain integrity fix completed');
    return true;
  } catch (error) {
    console.error('Error fixing blockchain integrity:', error);
    return false;
  }
}

// POST /report - Submit a safety incident report with multimedia support
app.post('/report', upload.array('media', 5), async (req, res) => {
  try {
    const { 
      reporter = 'Anonymous User', 
      location, 
      description, 
      reportType = 'incident',
      latitude,
      longitude
    } = req.body;
    
    if (!location) {
      return res.status(400).json({ 
        error: 'Missing required field: location' 
      });
    }
    
    const latestBlock = await getLatestBlock();
    let newIndex = 0;
    let previousHash = '0';
    
    if (latestBlock) {
      newIndex = latestBlock.index + 1;
      previousHash = latestBlock.hash;
    }
    
    // Prepare report data
    const reportData = {
      reporter,
      location,
      description: description || '',
      reportType,
      timestamp: Date.now(),
      mediaCount: req.files ? req.files.length : 0,
      mediaTypes: req.files ? req.files.map(f => getFileType(f.mimetype)) : []
    };
    
    const newBlock = new Block(
      newIndex,
      Date.now(),
      reportData,
      previousHash
    );
    
    // Save the block first
    const savedBlock = await saveBlock(newBlock);
    
    // Get the database ID for the saved block
    const { data: blockData, error } = await supabase
      .from('blocks')
      .select('id')
      .eq('block_index', newBlock.index)
      .single();
      
    if (error) throw error;
    
    // Save location data with precise coordinates if provided
    if (reportData.location) {
      await saveLocationData(blockData.id, {
        location_text: reportData.location,
        latitude: isFinite(Number(latitude)) ? Number(latitude) : null,
        longitude: isFinite(Number(longitude)) ? Number(longitude) : null,
        location_source: 'map_picker'
      });
    }
    
    // Then save associated media files
    let mediaFiles = [];
    if (req.files && req.files.length > 0) {
      mediaFiles = await saveMediaFiles(blockData.id, req.files);
    }
    
    res.json({ 
      message: 'Multimedia report added to blockchain', 
      blockIndex: newBlock.index, 
      hash: newBlock.hash,
      mediaCount: req.files ? req.files.length : 0,
      mediaFiles: req.files ? req.files.map(f => ({
        originalName: f.originalname,
        type: getFileType(f.mimetype),
        size: f.size,
        url: `/uploads/${f.filename}`
      })) : []
    });
  } catch (error) {
    console.error('Error adding multimedia report:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// GET /chain - View all reports in the blockchain
app.get('/chain', async (req, res) => {
  try {
    const blockchain = await loadBlockchain();

    // Attach riskLevel derived from reportType (Option B mapping)
    const mapRisk = (rt) => {
      const v = (rt || '').toString().toLowerCase();
      if (v === 'assault' || v === 'robbery') return 'high';
      if (v === 'accident' || v === 'vandalism') return 'medium';
      if (v === 'noise' || v === 'lost item' || v === 'lost_item' || v === 'lost-item') return 'low';
      return 'low';
    };
    for (const b of blockchain) {
      const rt = b?.data?.reportType;
      b.riskLevel = mapRisk(rt);
    }
    
    // Optionally include media files
    if (req.query.includeMedia === 'true') {
      const { data: blocksWithId, error } = await supabase
        .from('blocks')
        .select('id, block_index')
        .order('block_index', { ascending: true });
        
      if (error) throw error;
      
      for (let i = 0; i < blockchain.length; i++) {
        const blockRecord = blocksWithId.find(b => b.block_index === blockchain[i].index);
        if (blockRecord) {
          // Add media data
          const media = await getMediaForBlock(blockRecord.id);
          blockchain[i].media = media.map(m => ({
            fileName: m.file_name,
            fileType: m.file_type,
            mimeType: m.mime_type,
            fileSize: m.file_size,
            fileUrl: m.file_url,
            uploadTimestamp: m.upload_timestamp
          }));
          
          // Add location data with coordinates
          const location = await getLocationForBlock(blockRecord.id);
          if (location) {
            blockchain[i].locationDetails = {
              locationText: location.location_text,
              latitude: location.latitude ?? null,
              longitude: location.longitude ?? null,
              locationSource: location.location_source,
              locationTimestamp: location.location_timestamp
            };
          }
        }
      }
    }
    
    res.json({ chain: blockchain, length: blockchain.length });
  } catch (error) {
    console.error('Error loading chain:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /chain/filter - Filter reports server-side by risk level and incident type
// Query params:
//   risk=high|medium|low (optional, multiple allowed via comma-separated)
//   type=<reportType> (optional, multiple allowed via comma-separated)
//   includeMedia=true|false (optional)
//   offset, limit for simple pagination (optional)
app.get('/chain/filter', async (req, res) => {
  try {
    const includeMedia = String(req.query.includeMedia) === 'true';
    const offset = Number(req.query.offset || 0);
    const limit = Math.min(Math.max(Number(req.query.limit || 100), 1), 500);

    // Normalize filters
    const riskFilters = (req.query.risk ? String(req.query.risk).split(',') : [])
      .map(r => r.trim().toLowerCase())
      .filter(r => r === 'high' || r === 'medium' || r === 'low');
    const typeFilters = (req.query.type ? String(req.query.type).split(',') : [])
      .map(t => t.trim().toLowerCase())
      .filter(Boolean);

    // Load chain and compute risk
    const blockchain = await loadBlockchain();
    const mapRisk = (rt) => {
      const v = (rt || '').toString().toLowerCase();
      if (v === 'assault' || v === 'robbery') return 'high';
      if (v === 'accident' || v === 'vandalism') return 'medium';
      if (v === 'noise' || v === 'lost item' || v === 'lost_item' || v === 'lost-item') return 'low';
      return 'low';
    };
    for (const b of blockchain) {
      b.riskLevel = mapRisk(b?.data?.reportType);
      b.typeNormalized = (b?.data?.reportType || '').toString().toLowerCase();
    }

    // Apply filters
    let filtered = blockchain;
    if (riskFilters.length) {
      filtered = filtered.filter(b => riskFilters.includes(b.riskLevel));
    }
    if (typeFilters.length) {
      filtered = filtered.filter(b => typeFilters.includes(b.typeNormalized));
    }

    const total = filtered.length;
    const paged = filtered.slice(offset, offset + limit);

    if (includeMedia) {
      const { data: blocksWithId, error } = await supabase
        .from('blocks')
        .select('id, block_index')
        .order('block_index', { ascending: true });
      if (error) throw error;
      for (let i = 0; i < paged.length; i++) {
        const blockRecord = blocksWithId.find(b => b.block_index === paged[i].index);
        if (blockRecord) {
          const media = await getMediaForBlock(blockRecord.id);
          paged[i].media = media.map(m => ({
            fileName: m.file_name,
            fileType: m.file_type,
            mimeType: m.mime_type,
            fileSize: m.file_size,
            fileUrl: m.file_url,
            uploadTimestamp: m.upload_timestamp
          }));
          const location = await getLocationForBlock(blockRecord.id);
          if (location) {
            paged[i].locationDetails = {
              locationText: location.location_text,
              latitude: location.latitude ?? null,
              longitude: location.longitude ?? null,
              locationSource: location.location_source,
              locationTimestamp: location.location_timestamp
            };
          }
        }
      }
    }

    res.json({ chain: paged, length: paged.length, total, offset, limit });
  } catch (error) {
    console.error('Error filtering chain:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Enhanced validation function that returns detailed tampering information
function validateBlockchainWithDetails(chain) {
  const result = {
    isValid: true,
    totalBlocks: chain.length,
    tamperedBlocks: [],
    errors: []
  };
  
  console.log(`Validating blockchain with ${chain.length} blocks...`);
  
  for (let i = 0; i < chain.length; i++) {
    const currentBlock = chain[i];
    const blockErrors = [];
    
    // Validate block hash
    const expectedHash = calculateBlockHash(
      currentBlock.index,
      currentBlock.timestamp,
      currentBlock.data,
      currentBlock.previousHash
    );
    
    if (currentBlock.hash !== expectedHash) {
      blockErrors.push({
        type: 'HASH_MISMATCH',
        message: 'Block hash does not match calculated hash',
        expected: expectedHash,
        actual: currentBlock.hash,
        dataUsed: {
          index: currentBlock.index,
          timestamp: currentBlock.timestamp,
          data: currentBlock.data,
          previousHash: currentBlock.previousHash
        }
      });
    }
    
    // Check previous hash linkage (skip for genesis block)
    if (i > 0) {
      const previousBlock = chain[i - 1];
      if (currentBlock.previousHash !== previousBlock.hash) {
        blockErrors.push({
          type: 'PREVIOUS_HASH_MISMATCH',
          message: 'Previous hash reference is incorrect',
          expected: previousBlock.hash,
          actual: currentBlock.previousHash
        });
      }
    }
    
    if (blockErrors.length > 0) {
      result.isValid = false;
      result.tamperedBlocks.push({
        index: i,
        block: currentBlock,
        errors: blockErrors
      });
    }
    
    console.log(`Block ${i}: ${blockErrors.length === 0 ? 'VALID' : 'TAMPERED'}`);
  }
  
  if (!result.isValid) {
    result.errors = [`${result.tamperedBlocks.length} block(s) have been tampered with`];
  }
  
  console.log(`Validation complete: ${result.isValid ? 'VALID' : 'INVALID'}`);
  return result;
}

// GET /verify - Check blockchain integrity with detailed information
app.get('/verify', async (req, res) => {
  try {
    const blockchain = await loadBlockchain();
    const validationResult = validateBlockchainWithDetails(blockchain);
    
    const response = {
      isValid: validationResult.isValid,
      message: validationResult.isValid ? 'Blockchain is valid' : 'Blockchain has been tampered with!',
      totalBlocks: validationResult.totalBlocks,
      tamperedBlocks: validationResult.tamperedBlocks.length,
      details: validationResult.isValid ? null : {
        tamperedBlocks: validationResult.tamperedBlocks.map(tb => ({
          blockIndex: tb.index,
          errors: tb.errors,
          blockData: {
            hash: tb.block.hash,
            previousHash: tb.block.previousHash,
            timestamp: tb.block.timestamp,
            data: tb.block.data
          }
        }))
      }
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error verifying chain:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /stats - Get blockchain statistics
app.get('/stats', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('blocks')
      .select('id, block_index, timestamp, data')
      .order('block_index', { ascending: false });

    if (error) throw error;

    const stats = {
      totalBlocks: data.length,
      latestBlock: data[0]?.block_index || 0,
      oldestTimestamp: data[data.length - 1]?.timestamp,
      latestTimestamp: data[0]?.timestamp,
      reportTypes: {},
      incidentTypeCounts: {},
      riskCounts: { high: 0, medium: 0, low: 0 },
      uniqueLocations: 0,
      uniqueHighRiskLocations: 0
    };

    // Risk mapping
    const mapRisk = (rt) => {
      const v = (rt || '').toString().toLowerCase();
      if (v === 'assault' || v === 'robbery') return 'high';
      if (v === 'accident' || v === 'vandalism') return 'medium';
      if (v === 'noise' || v === 'lost item' || v === 'lost_item' || v === 'lost-item') return 'low';
      return 'low';
    };

    // Collect block IDs for location lookup
    const blockIds = data.map(b => b.id);

    // Fetch locations for all blocks in one call
    let locationsMap = new Map();
    if (blockIds.length > 0) {
      const { data: locRows, error: locErr } = await supabase
        .from('report_locations')
        .select('block_id, location_text');
      if (locErr) throw locErr;
      for (const r of locRows || []) {
        if (r.block_id && r.location_text) {
          locationsMap.set(r.block_id, r.location_text);
        }
      }
    }

    // Compute counts
    const allLocationsSet = new Set();
    const highRiskLocationsSet = new Set();
    for (const row of data) {
      const type = row?.data?.reportType || row?.data?.type;
      const risk = mapRisk(type);
      stats.riskCounts[risk]++;

      const typeKey = (type || 'unknown').toString();
      stats.incidentTypeCounts[typeKey] = (stats.incidentTypeCounts[typeKey] || 0) + 1;

      // Legacy 'reportTypes' kept for backward compatibility (was by reporter before)
      const reporter = row?.data?.reporter || 'Unknown';
      stats.reportTypes[reporter] = (stats.reportTypes[reporter] || 0) + 1;

      const loc = locationsMap.get(row.id);
      if (loc) {
        allLocationsSet.add(loc);
        if (risk === 'high') highRiskLocationsSet.add(loc);
      }
    }

    stats.uniqueLocations = allLocationsSet.size;
    stats.uniqueHighRiskLocations = highRiskLocationsSet.size;

    res.json(stats);
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /block/:index/media - Get media files for a specific block
app.get('/block/:index/media', async (req, res) => {
  try {
    const blockIndex = parseInt(req.params.index);
    
    const { data: blockData, error } = await supabase
      .from('blocks')
      .select('id')
      .eq('block_index', blockIndex)
      .single();
      
    if (error || !blockData) {
      return res.status(404).json({ error: 'Block not found' });
    }
    
    const media = await getMediaForBlock(blockData.id);
    res.json({ 
      blockIndex,
      mediaCount: media.length,
      media: media.map(m => ({
        id: m.id,
        fileName: m.file_name,
        fileType: m.file_type,
        mimeType: m.mime_type,
        fileSize: m.file_size,
        fileUrl: m.file_url,
        uploadTimestamp: m.upload_timestamp
      }))
    });
  } catch (error) {
    console.error('Error getting block media:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /report/text - Submit a text-only report (backward compatibility)
app.post('/report/text', async (req, res) => {
  try {
    const { reporter = 'Anonymous User', location, description } = req.body;
    
    if (!location || !description) {
      return res.status(400).json({ 
        error: 'Missing required fields: location, description' 
      });
    }
    
    // Create form data to use the main report endpoint
    req.body.reportType = 'text';
    req.files = []; // No files for text-only reports
    
    // Call the main report handler
    const latestBlock = await getLatestBlock();
    let newIndex = 0;
    let previousHash = '0';
    
    if (latestBlock) {
      newIndex = latestBlock.index + 1;
      previousHash = latestBlock.hash;
    }
    
    const newBlock = new Block(
      newIndex,
      Date.now(),
      { reporter, location, description, reportType: 'text', mediaCount: 0 },
      previousHash
    );
    
    await saveBlock(newBlock);
    
    res.json({ 
      message: 'Text report added to blockchain', 
      blockIndex: newBlock.index, 
      hash: newBlock.hash 
    });
  } catch (error) {
    console.error('Error adding text report:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save location data to report_locations table
async function saveLocationData(blockId, locationData) {
  try {
    const payload = {
      block_id: blockId,
      location_text: locationData.location_text,
      location_source: locationData.location_source || 'user_input'
    };
    if (typeof locationData.latitude === 'number' && Number.isFinite(locationData.latitude)) {
      payload.latitude = locationData.latitude;
    }
    if (typeof locationData.longitude === 'number' && Number.isFinite(locationData.longitude)) {
      payload.longitude = locationData.longitude;
    }

    const { data, error } = await supabase
      .from('report_locations')
      .insert(payload);

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error saving location data:', error);
    throw error;
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
