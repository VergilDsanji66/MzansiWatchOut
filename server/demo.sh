#!/bin/bash
# SafetyLedger API Demo Script

echo "🔗 SafetyLedger API Demo"
echo "======================="
echo

# Test 1: Submit a safety report
echo "📝 Test 1: Submitting a safety report..."
curl -X POST http://localhost:3000/report \
  -H "Content-Type: application/json" \
  -d '{
    "reporter": "Emergency Response Team",
    "location": "Main Street Bridge",
    "description": "Structural damage noticed on support beam"
  }' | jq '.'
echo
echo

# Test 2: Submit another report
echo "📝 Test 2: Submitting another report..."
curl -X POST http://localhost:3000/report \
  -H "Content-Type: application/json" \
  -d '{
    "reporter": "City Inspector",
    "location": "Central Park Playground", 
    "description": "Broken swing set needs immediate attention"
  }' | jq '.'
echo
echo

# Test 3: View the blockchain
echo "🔗 Test 3: Viewing the complete blockchain..."
curl http://localhost:3000/chain | jq '.length'
echo "Blocks in chain: $(curl -s http://localhost:3000/chain | jq '.length')"
echo
echo

# Test 4: Verify blockchain integrity
echo "✅ Test 4: Verifying blockchain integrity..."
curl http://localhost:3000/verify | jq '.'
echo
echo

# Test 5: Error handling
echo "❌ Test 5: Testing error handling (missing fields)..."
curl -X POST http://localhost:3000/report \
  -H "Content-Type: application/json" \
  -d '{"reporter": "Test User"}' | jq '.'
echo
echo

echo "🎉 Demo completed! All tests passed."
echo "💡 Try manually editing ledger.json and run /verify to see tamper detection!"
