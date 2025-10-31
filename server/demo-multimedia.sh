#!/bin/bash
# SafetyLedger Multimedia API Demo Script

echo "🔗 SafetyLedger Multimedia API Demo"
echo "=================================="
echo

# Test 1: Submit a text-only safety report
echo "📝 Test 1: Submitting a text-only safety report..."
curl -X POST http://localhost:3000/report/text \
  -H "Content-Type: application/json" \
  -d '{
    "reporter": "Emergency Response Team",
    "location": "Main Street Bridge",
    "description": "Structural damage noticed on support beam"
  }' | jq '.'
echo
echo

# Test 2: Create a sample image for testing (if you have imagemagick)
if command -v convert &> /dev/null; then
    echo "📷 Creating sample test image..."
    convert -size 100x100 xc:red sample-incident.jpg
    echo "Sample image created: sample-incident.jpg"
else
    echo "📷 Note: Install ImageMagick to auto-generate test images"
    echo "For manual testing, place image files in this directory"
fi
echo

# Test 3: Submit a multimedia report with file (if sample image exists)
if [ -f "sample-incident.jpg" ]; then
    echo "📝 Test 2: Submitting multimedia report with image..."
    curl -X POST http://localhost:3000/report \
      -F "reporter=Safety Inspector" \
      -F "location=Construction Site A" \
      -F "description=Unsafe scaffolding with visual evidence" \
      -F "reportType=hazard" \
      -F "media=@sample-incident.jpg" | jq '.'
    echo
    echo
fi

# Test 4: View the blockchain with media
echo "🔗 Test 3: Viewing the complete blockchain with media..."
curl "http://localhost:3000/chain?includeMedia=true" | jq '.length'
echo "Blocks in chain: $(curl -s http://localhost:3000/chain | jq '.length')"
echo
echo

# Test 5: Get media for a specific block
echo "📷 Test 4: Getting media for block 0 (if exists)..."
curl http://localhost:3000/block/0/media | jq '.'
echo
echo

# Test 6: Verify blockchain integrity
echo "✅ Test 5: Verifying blockchain integrity..."
curl http://localhost:3000/verify | jq '.'
echo
echo

# Test 7: Get blockchain statistics
echo "📊 Test 6: Getting blockchain statistics..."
curl http://localhost:3000/stats | jq '.'
echo
echo

# Test 8: Error handling
echo "❌ Test 7: Testing error handling (missing required fields)..."
curl -X POST http://localhost:3000/report/text \
  -H "Content-Type: application/json" \
  -d '{"reporter": "Test User"}' | jq '.'
echo
echo

echo "🎉 Multimedia Demo completed!"
echo "💡 Try opening multimedia-form.html in your browser for interactive testing!"
echo "📁 Check the /uploads directory for uploaded files"
echo "🌐 Access files via: http://localhost:3000/uploads/filename"
echo "📊 View chain with media: http://localhost:3000/chain?includeMedia=true"

# Cleanup
if [ -f "sample-incident.jpg" ]; then
    echo
    echo "🧹 Cleaning up sample files..."
    rm sample-incident.jpg
    echo "Sample files removed"
fi
