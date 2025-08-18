// Use dynamic import to work around module compatibility issues
// const { TokenChunker } = await import('chonkie');
import dotenv from 'dotenv';

import { TokenChunker } from 'chonkie';
dotenv.config();
console.log(process.env.TEST_KEY);
async function main() {
  // Create a token chunker with default options
  const chunker = await TokenChunker.create();

  // Chunk a string
  const chunks = await chunker.chunk('Woah! Chonkie is such a great ts library!');

  // Print the chunks
  for (const chunk of chunks) {
    console.log(chunk.text);
    console.log(chunk.tokenCount);
  }
}

main();