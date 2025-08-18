import { Pinecone } from "@pinecone-database/pinecone";
import * as fs from "fs";
import dotenv from "dotenv";
import { getCommandLineArgs } from "./utils.js";

dotenv.config();

async function main() {
  dotenv.config();

  // Get command line flags
  const flags = getCommandLineArgs();

  if (!flags.indexName) {
    console.error("Error: indexName is not set");
    return;
  }

  if (!flags.namespace) {
    console.error("Error: namespace is not set");
    return;
  }
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) {
    console.error("Error: PINECONE_API_KEY is not set");
    return;
  }

  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY ?? "<no-key>",
  });

  // Use command line flag for index name, fallback to environment variable
  const indexName =
    (flags.indexName as string) ?? process.env.PINECONE_INDEX_NAME;
  if (!indexName) {
    console.error("Error: indexName is not set");
    return;
  }

  // Get namespace from command line flag, fallback to environment variable or default
  const namespace =
    (flags.namespace as string) ?? process.env.PINECONE_NAMESPACE;

  if (!namespace) {
    console.error("Error: namespace is not set");
    return;
  }
  let index;
  try {
    index = await pinecone.Index(indexName).namespace(namespace);
  } catch (error) {
    console.error(`Could not find index: ${indexName}`);
    return;
  }

  const fileName = flags.fileName as string;
  const chunks = JSON.parse(
    fs.readFileSync(`local/${fileName}-chunks.json`, "utf8")
  );

  console.log(
    `Upserting ${chunks.length} chunks to index: ${indexName}, namespace: ${namespace}`
  );

  try {
    // Upsert the records into a namespace
    await index.upsertRecords(chunks);
  } catch (error) {
    console.error("Error: could not upsert records");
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
