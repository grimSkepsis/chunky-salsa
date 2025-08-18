import { TokenChunker } from 'chonkie';
import * as fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function main() {
  try {
    // Extract text from PDF using pdftotext command-line tool
    console.log('Extracting text from PDF using pdftotext...');
    
    const pdfPath = 'local/feats.pdf';
    const outputPath = 'local/feats.txt';
    
    // Run pdftotext command
    await execAsync(`pdftotext "${pdfPath}" "${outputPath}"`);
    
    // Read the extracted text
    console.log('Reading extracted text...');
    const text = fs.readFileSync(outputPath, 'utf-8');
    
    console.log(`Extracted ${text.length} characters of text`);
    
    // Clean up the temporary text file
    fs.unlinkSync(outputPath);
    
    // Create a token chunker with default options
    console.log('Creating token chunker...');
    const chunker = await TokenChunker.create();

    // Chunk the extracted text
    console.log('Chunking text...');
    const chunks = await chunker.chunk(text);

    // Print the chunks
    console.log(`\nGenerated ${chunks.length} chunks:`);
    console.log('='.repeat(50));
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (chunk) {
        console.log(`\nChunk ${i + 1} (${chunk.tokenCount} tokens):`);
        console.log('-'.repeat(30));
        console.log(chunk.text);
        console.log('-'.repeat(30));
      }
    }
    
  } catch (error) {
    console.error('Error processing PDF:', error);
  }
}

main();