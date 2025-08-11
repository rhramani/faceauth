// Test file for Base64 conversion functionality
import { validateBase64Image, compressBase64Image } from './imageUtils';

// Test Base64 validation
export const testBase64Validation = () => {
  console.log('Testing Base64 validation...');
  
  // Test valid Base64 image
  const validBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=';
  
  const validation = validateBase64Image(validBase64);
  console.log('Valid Base64 test:', validation);
  
  // Test invalid Base64
  const invalidBase64 = 'not-a-base64-string';
  const invalidValidation = validateBase64Image(invalidBase64);
  console.log('Invalid Base64 test:', invalidValidation);
  
  // Test empty string
  const emptyValidation = validateBase64Image('');
  console.log('Empty string test:', emptyValidation);
  
  return {
    valid: validation.isValid,
    invalid: !invalidValidation.isValid,
    empty: !emptyValidation.isValid
  };
};

// Test Base64 compression
export const testBase64Compression = async () => {
  console.log('Testing Base64 compression...');
  
  // Create a simple test image (1x1 pixel)
  const canvas = document.createElement('canvas');
  canvas.width = 100;
  canvas.height = 100;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, 100, 100);
    
    const originalBase64 = canvas.toDataURL('image/jpeg', 1.0);
    console.log('Original size:', originalBase64.length);
    
    try {
      const compressed = await compressBase64Image(originalBase64, 50, 50, 0.5);
      console.log('Compressed size:', compressed.length);
      console.log('Compression ratio:', (compressed.length / originalBase64.length * 100).toFixed(1) + '%');
      
      return {
        originalSize: originalBase64.length,
        compressedSize: compressed.length,
        compressionRatio: compressed.length / originalBase64.length
      };
    } catch (error) {
      console.error('Compression test failed:', error);
      return null;
    }
  }
  
  return null;
};

// Run all tests
export const runBase64Tests = async () => {
  console.log('=== Base64 Conversion Tests ===');
  
  const validationResults = testBase64Validation();
  console.log('Validation test results:', validationResults);
  
  const compressionResults = await testBase64Compression();
  console.log('Compression test results:', compressionResults);
  
  console.log('=== Tests Complete ===');
  
  return {
    validation: validationResults,
    compression: compressionResults
  };
};
