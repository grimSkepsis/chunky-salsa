// Import the Pinecone library
import { Pinecone } from "@pinecone-database/pinecone";
import dotenv from "dotenv";
import { getCommandLineArgs } from "./utils.js";
import { z } from "zod";

dotenv.config();

const CreateIndexFlagSchema = z.object({
  indexName: z.string().describe("The name of the Pinecone index to create"),
});

// Initialize a Pinecone client with your API key
const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY ?? "<no-key>" });

// Create a dense index with integrated embedding
const flags = getCommandLineArgs();
let parsedFlags;
try {
  parsedFlags = CreateIndexFlagSchema.parse(flags);
} catch (error) {
  console.error("Error: invalid flags");
  console.error(error);
  process.exit(1);
}
const { indexName } = parsedFlags;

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
