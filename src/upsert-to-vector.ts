import { Pinecone } from "@pinecone-database/pinecone";
import * as fs from "fs";
import dotenv from "dotenv";
import { getCommandLineArgs } from "./utils.js";
import { z } from "zod";

dotenv.config();

const UpsertFlagSchema = z.object({
  indexName: z.string().describe("The name of the Pinecone index to upsert to"),
  namespace: z.string().describe("The namespace to upsert to"),
  fileName: z.string().describe("The name of the file to upsert"),
});

async function main() {
  dotenv.config();

  // Get command line flags
  const flags = getCommandLineArgs();
  let parsedFlags;
  try {
    parsedFlags = UpsertFlagSchema.parse(flags);
  } catch (error) {
    console.error("Error: invalid flags");
    console.error(error);
    process.exit(1);
  }

  const { indexName, namespace, fileName } = parsedFlags;

  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) {
    console.error("Error: PINECONE_API_KEY is not set");
    return;
  }

  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY ?? "<no-key>",
  });

  let index;
  try {
    index = await pinecone.Index(parsedFlags.indexName);
    const indexInfo = await index.describeIndexStats();
    console.log(indexInfo);
    index = index.namespace(parsedFlags.namespace);
  } catch (error) {
    console.error(`Could not find index: ${parsedFlags.indexName}`);
    return;
  }

  const chunks = JSON.parse(
    fs.readFileSync(`local/${fileName}-chunks.json`, "utf8")
  );

  console.log(
    `Upserting ${chunks.length} chunks to index: ${indexName}, namespace: ${namespace}`
  );

  try {
    for (let i = 0; i < chunks.length; i += 90) {
      const batch = chunks.slice(i, i + 90);
      // Upsert the records into a namespace
      await index.upsertRecords(batch);
    }
  } catch (error) {
    console.error("Error: could not upsert records");
    console.error(error);
    return;
  }
  console.log(
    "Upserted to Pinecone Index: ",
    indexName,
    "Namespace: ",
    namespace
  );
}

main();
