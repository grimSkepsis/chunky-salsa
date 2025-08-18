// Import the Pinecone library
import { Pinecone } from "@pinecone-database/pinecone";
import dotenv from "dotenv";

dotenv.config();

// Initialize a Pinecone client with your API key
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY ?? "<no-key>" });

// Create a dense index with integrated embedding
const indexName = "quickstart-js";
await pc.createIndexForModel({
  name: indexName,
  cloud: "aws",
  region: "us-east-1",
  embed: {
    model: "llama-text-embed-v2",
    fieldMap: { text: "chunk_text" },
  },
  waitUntilReady: true,
});
