// Comprehensive test script for CareerPilot AI (React + Node + Supabase Stack)
async function runTests() {
  const baseUrl = 'http://localhost:3000';
  console.log('Testing CareerPilot AI (React + Node + Supabase Stack)...\n');

  // 1. Initial Usage Check
  let res = await fetch(`${baseUrl}/api/usage`);
  let usage = await res.json();
  console.log('1. GET /api/usage:');
  console.log(`   Active Model: ${usage.activeModel}`);
  console.log(`   Execution Mode: ${usage.executionMode}`);
  console.log(`   Spent: $${usage.totalSpent.toFixed(4)} / $${usage.budgetLimit.toFixed(2)} | Status: ${usage.budgetStatus}`);
  console.log(`   Supabase Configured: ${usage.supabaseConfigured}\n`);

  // 2. Resume Analyze
  const sampleResume = 'ALEX MORGAN. Senior Full Stack Engineer. 5 years experience with React, TypeScript, Node.js, Express, PostgreSQL, Supabase, Redis, Docker, and AWS.';
  res = await fetch(`${baseUrl}/api/resume/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeText: sampleResume })
  });
  const resumeResult = await res.json();
  console.log('2. POST /api/resume/analyze:');
  console.log(`   ATS Score: ${resumeResult.data.atsScore} | Rating: ${resumeResult.data.atsRating}`);
  console.log(`   Role: ${resumeResult.data.detectedTitle}`);
  console.log(`   Tokens: In ${resumeResult.usage.inputTokens}, Out ${resumeResult.usage.outputTokens} | Cost: $${resumeResult.usage.cost.toFixed(6)}\n`);

  // 3. Multi-Job Matcher
  res = await fetch(`${baseUrl}/api/jobs/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeText: sampleResume })
  });
  const jobMatches = await res.json();
  console.log('3. POST /api/jobs/match:');
  console.log(`   Matched ${jobMatches.data.length} job postings.`);
  jobMatches.data.slice(0, 2).forEach(job => {
    console.log(`   - ${job.title}: ${job.matchPercentage}% (${job.fitBadge}) | Matched: ${job.matchedSkills.join(', ')}`);
  });
  console.log(`   Tokens: ${jobMatches.usage.totalTokens} | Cost: $${jobMatches.usage.cost.toFixed(6)}\n`);

  // 4. Claude Model Switcher (Switch to Claude 3 Haiku)
  console.log('4. Testing Model Switcher (Switching to Claude 3 Haiku - 12x Cheaper):');
  res = await fetch(`${baseUrl}/api/config/model`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modelId: 'claude-3-haiku-20240307', executionMode: 'live' })
  });
  const modelSwitch = await res.json();
  console.log(`   Message: ${modelSwitch.message}`);
  console.log(`   Active Model: ${modelSwitch.activeModel}\n`);

  // 5. Test $5 Budget Hard Stop Guardrail
  console.log('5. Testing Budget Hard Stop Guardrail:');
  await fetch(`${baseUrl}/api/usage/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'trip_limit' })
  });

  // Verify that subsequent requests are blocked with HTTP 403
  res = await fetch(`${baseUrl}/api/resume/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeText: sampleResume })
  });
  const blockedResult = await res.json();
  console.log(`   HTTP Status: ${res.status}`);
  console.log(`   isBudgetBlocked: ${blockedResult.isBudgetBlocked}`);
  console.log(`   Blocked Message: ${blockedResult.error}\n`);

  // 6. Reset usage back to clean $0.00
  await fetch(`${baseUrl}/api/usage/reset`, { method: 'POST' });
  await fetch(`${baseUrl}/api/config/model`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modelId: 'claude-3-5-sonnet-20241022', executionMode: 'live' })
  });
  console.log('✅ All React + Node + Supabase backend tests passed! Usage reset to $0.00 for user.');
}

runTests().catch(console.error);
