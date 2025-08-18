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
    console.log(`Text saved to: ${outputPath}`);
    
    // Create a token chunker with default options
    console.log('Creating token chunker...');
    const chunker = await TokenChunker.create();

    // Chunk the extracted text
    console.log('Chunking text...');
    const chunks = await chunker.chunk(text);

    // Save chunks to JSON file
    const chunksData = chunks.map((chunk, index) => ({
      chunkNumber: index + 1,
      tokenCount: chunk?.tokenCount || 0,
      text: chunk?.text || '',
      startIndex: chunk?.startIndex || 0,
      endIndex: chunk?.endIndex || 0
    }));
    
    const chunksPath = 'local/chunks.json';
    fs.writeFileSync(chunksPath, JSON.stringify(chunksData, null, 2));
    
    console.log(`\nGenerated ${chunks.length} chunks`);
    console.log(`Chunks saved to: ${chunksPath}`);
    
    // Also log a summary to console
    console.log('\nChunk Summary:');
    console.log('='.repeat(50));
    chunksData.forEach(chunk => {
      console.log(`Chunk ${chunk.chunkNumber}: ${chunk.tokenCount} tokens`);
    });
    
  } catch (error) {
    console.error('Error processing PDF:', error);
  }
}

main();