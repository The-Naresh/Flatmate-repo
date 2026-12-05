const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { upload, persistUploadedFile, hasCloudinary } = require('../middleware/upload');

const router = express.Router();

router.post('/', requireAuth, upload.array('images', 6), async (req, res) => {
  try {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'No image files uploaded.' });
    }
    const urls = await Promise.all(files.map((f) => persistUploadedFile(f, req)));
    return res.status(201).json({
      urls,
      storage: hasCloudinary ? 'cloudinary' : 'local',
    });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ message: err.message || 'Image upload failed.' });
  }
});

module.exports = router;
