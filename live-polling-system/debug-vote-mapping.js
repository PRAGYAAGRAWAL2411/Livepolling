// Debug script to test vote mapping logic
console.log('Testing vote mapping logic...\n');

// Frontend: Student selects option (1-based indexing)
const selectedAnswers = [1, 2, 3, 4];

console.log('Frontend (Student) -> Backend mapping:');
selectedAnswers.forEach(answer => {
  const optionKey = String.fromCharCode(65 + (answer - 1)); // A, B, C, D
  console.log(`Student selects option ${answer} -> Backend key: "${optionKey}"`);
});

console.log('\nBackend -> Frontend (Teacher) mapping:');
// Backend sends results with keys A, B, C, D
const backendResults = { A: 5, B: 3, C: 1, D: 7 };

console.log('Backend results:', backendResults);

// Frontend maps back to display (0-based indexing for array)
const frontendOptions = ['Option 1', 'Option 2', 'Option 3', 'Option 4'];

frontendOptions.forEach((option, index) => {
  const optionKey = String.fromCharCode(65 + index); // A, B, C, D
  const votes = backendResults[optionKey] || 0;
  console.log(`Frontend option ${index + 1} (${option}) <- Backend key "${optionKey}": ${votes} votes`);
});

console.log('\n✅ Vote mapping test completed!');
