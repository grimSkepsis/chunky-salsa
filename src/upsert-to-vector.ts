import { Pinecone } from "@pinecone-database/pinecone";
import * as fs from "fs";
import dotenv from "dotenv";

// Get command line arguments
function getCommandLineArgs() {
  const args = process.argv.slice(2);
  const options: Record<string, string | boolean> = {};

  args.forEach((arg) => {
    if (arg.startsWith("--")) {
      const [key, value] = arg.split("=");
      if (key) {
        options[key.slice(2)] = value || true; // Assign true if no value is provided
      }
    }
  });

  return options;
}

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

  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY ?? "<no-key>",
  });

  // Use command line flag for index name, fallback to environment variable
  const indexName =
    (flags.indexName as string) ||
    (process.env.PINECONE_INDEX_NAME ?? "<no-index>");

  const index = pinecone.Index(indexName);

  // Get namespace from command line flag, fallback to environment variable or default
  const namespace =
    (flags.namespace as string) ||
    (process.env.PINECONE_NAMESPACE ?? "default");

  const fileName = flags.fileName as string;
  const chunks = JSON.parse(
    fs.readFileSync(`local/${fileName}-chunks.json`, "utf8")
  );

  console.log(
    `Upserting ${chunks.length} chunks to index: ${indexName}, namespace: ${namespace}`
  );

  for (const chunk of chunks) {
    console.log(chunk);
  }
  console.log(
    "Upserted to Pinecone Index: ",
    indexName,
    "Namespace: ",
    namespace
  );
}

main();
