import { TokenChunker } from "chonkie";
import * as fs from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import * as path from "path";

const execAsync = promisify(exec);

async function main() {
  try {
    // Extract text from PDF using pdftotext command-line tool
    console.log("Extracting text from PDF using pdftotext...");

    const pdfPath = "local/feats.pdf";
    const outputPath = "local/feats.txt";

    // Extract the base filename without extension
    const fileName = path.basename(pdfPath, path.extname(pdfPath));

    // Run pdftotext command with page markers
    await execAsync(
      `pdftotext -layout -f 1 -l 999 "${pdfPath}" "${outputPath}"`
    );

    // Read the extracted text
    console.log("Reading extracted text...");
    const text = fs.readFileSync(outputPath, "utf-8");

    console.log(`Extracted ${text.length} characters of text`);
    console.log(`Text saved to: ${outputPath}`);

    // Create a token chunker with default options
    console.log("Creating token chunker...");
    const chunker = await TokenChunker.create();

    // Chunk the extracted text
    console.log("Chunking text...");
    const chunks = await chunker.chunk(text);

    // Function to determine page number based on character position
    // This is a simplified approach - we'll look for page markers in the text
    function getPageNumber(charIndex: number, text: string): number {
      // Look for page markers like "5476524", "5476525", etc. that appear in the text
      const pageMarkers = text.match(/\n(\d{7})\n/g);
      if (!pageMarkers) return 1;

      let currentPage = 1;
      let lastMarkerPos = 0;

      for (let i = 0; i < pageMarkers.length; i++) {
        const marker = pageMarkers[i];
        if (marker) {
          const markerPos = text.indexOf(marker, lastMarkerPos);

          if (charIndex >= markerPos) {
            currentPage = i + 1;
            lastMarkerPos = markerPos;
          } else {
            break;
          }
        }
      }

      return currentPage;
    }

    // Save chunks to JSON file
    const chunksData = chunks.map((chunk, index) => {
      const startIndex = chunk?.startIndex || 0;
      const endIndex = chunk?.endIndex || 0;
      const pageNumber = getPageNumber(startIndex, text);

      return {
        _id: `${fileName}-${index + 1}`,
        tokenCount: chunk?.tokenCount || 0,
        chunk_text: chunk?.text || "",
        startIndex: startIndex,
        endIndex: endIndex,
        pageNumber: pageNumber,
        fileName: fileName,
      };
    });

    const chunksPath = `local/${fileName}-chunks.json`;
    fs.writeFileSync(chunksPath, JSON.stringify(chunksData, null, 2));

    console.log(`\nGenerated ${chunks.length} chunks`);
    console.log(`Chunks saved to: ${chunksPath}`);

    // Also log a summary to console
    console.log("\nChunk Summary:");
    console.log("=".repeat(50));
    chunksData.forEach((chunk) => {
      console.log(
        `Chunk ${chunk._id}: ${chunk.tokenCount} tokens (Page ${chunk.pageNumber}) - File: ${chunk.fileName}`
      );
    });
  } catch (error) {
    console.error("Error processing PDF:", error);
  }
}

main();
