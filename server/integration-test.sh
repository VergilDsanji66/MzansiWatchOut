#!/bin/bash

# Integration test for the merged Watch Out Mzansi server
echo "🧪 Testing Watch Out Mzansi Server Integration..."

# Start server in background
echo "🚀 Starting server..."
node server.js &
SERVER_PID=$!

# Wait a moment for server to start
sleep 3

echo "📡 Testing API endpoints..."

# Test 1: Health check (GET chain endpoint)
echo "Test 1: Getting blockchain..."
curl -s http://localhost:3000/chain | grep -q "genesis" && echo "✅ Blockchain endpoint working" || echo "❌ Blockchain endpoint failed"

# Test 2: Submit a test report
echo "Test 2: Submitting test report..."
RESPONSE=$(curl -s -X POST http://localhost:3000/report \
  -H "Content-Type: application/json" \
  -d '{
    "reporter": "Test User",
    "location": "Test Location",
    "description": "Test incident for integration testing"
  }')

if echo "$RESPONSE" | grep -q "blockchain"; then
  echo "✅ Report submission working"
else
  echo "❌ Report submission failed"
fi

# Test 3: Verify blockchain integrity
echo "Test 3: Verifying blockchain integrity..."
curl -s http://localhost:3000/verify | grep -q "valid" && echo "✅ Blockchain verification working" || echo "❌ Blockchain verification failed"

# Test 4: Get statistics
echo "Test 4: Getting blockchain statistics..."
curl -s http://localhost:3000/stats | grep -q "total" && echo "✅ Statistics endpoint working" || echo "❌ Statistics endpoint failed"

# Clean up
echo "🧹 Cleaning up..."
kill $SERVER_PID 2>/dev/null
wait $SERVER_PID 2>/dev/null

echo "✨ Integration test completed!"
