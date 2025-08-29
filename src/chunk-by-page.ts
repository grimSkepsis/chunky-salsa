import { TokenChunker } from "chonkie";
import * as fs from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import * as path from "path";

const execAsync = promisify(exec);

interface PageChunk {
  _id: string;
  tokenCount: number;
  chunk_text: string;
  pageNumber: number;
  fileName: string;
  startIndex: number;
  endIndex: number;
}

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

    // Split text into pages based on page markers
    console.log("Splitting text into pages...");
    const pages = splitTextIntoPages(text);
    console.log(`Identified ${pages.length} pages`);

    // Create a token chunker with default options
    console.log("Creating token chunker...");
    const chunker = await TokenChunker.create();

    // Process each page separately
    const allChunks: PageChunk[] = [];
    let chunkIndex = 1;

    for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
      const pageText = pages[pageIndex];
      const pageNumber = pageIndex + 1;

      if (!pageText || pageText.trim().length === 0) {
        console.log(`Page ${pageNumber}: Empty page, skipping`);
        continue;
      }

      console.log(
        `Processing page ${pageNumber} (${pageText.length} characters)`
      );

      // Chunk the page text
      const pageChunks = await chunker.chunk(pageText);

      // Convert page chunks to our format
      const pageChunkData = pageChunks.map((chunk, chunkIndexInPage) => {
        const startIndex = chunk?.startIndex || 0;
        const endIndex = chunk?.endIndex || 0;

        return {
          _id: `${fileName}-page${pageNumber}-chunk${chunkIndexInPage + 1}`,
          tokenCount: chunk?.tokenCount || 0,
          chunk_text: chunk?.text || "",
          startIndex: startIndex,
          endIndex: endIndex,
          pageNumber: pageNumber,
          fileName: fileName,
        };
      });

      allChunks.push(...pageChunkData);
      chunkIndex += pageChunks.length;
    }

    // Save chunks to JSON file
    const chunksPath = `local/${fileName}-page-chunks.json`;
    fs.writeFileSync(chunksPath, JSON.stringify(allChunks, null, 2));

    console.log(
      `\nGenerated ${allChunks.length} chunks across ${pages.length} pages`
    );
    console.log(`Chunks saved to: ${chunksPath}`);

    // Also log a summary to console
    console.log("\nChunk Summary:");
    console.log("=".repeat(60));

    // Group chunks by page for better display
    const chunksByPage = groupChunksByPage(allChunks);
    Object.keys(chunksByPage).forEach((pageNumStr) => {
      const pageNum = parseInt(pageNumStr, 10);
      const pageChunks = chunksByPage[pageNum];
      if (pageChunks) {
        const totalTokens = pageChunks.reduce(
          (sum: number, chunk: PageChunk) => sum + chunk.tokenCount,
          0
        );
        console.log(
          `Page ${pageNum}: ${pageChunks.length} chunks, ${totalTokens} total tokens`
        );

        pageChunks.forEach((chunk: PageChunk) => {
          console.log(`  ${chunk._id}: ${chunk.tokenCount} tokens`);
        });
      }
    });
  } catch (error) {
    console.error("Error processing PDF:", error);
  }
}

/**
 * Split text into pages based on page markers
 * Looks for patterns like "\n1234567\n" that indicate page boundaries
 */
function splitTextIntoPages(text: string): string[] {
  // Look for page markers - adjust this regex based on your PDF format
  // This pattern looks for 7-digit numbers on their own line
  const pageMarkerRegex = /\n(\d{7})\n/g;

  const pages: string[] = [];
  let lastIndex = 0;
  let match;

  // Reset regex state
  pageMarkerRegex.lastIndex = 0;

  while ((match = pageMarkerRegex.exec(text)) !== null) {
    const markerIndex = match.index;

    // Extract text from last position to this marker
    const pageText = text.substring(lastIndex, markerIndex).trim();
    if (pageText) {
      pages.push(pageText);
    }

    lastIndex = markerIndex + match[0].length;
  }

  // Add the last page (from last marker to end)
  const lastPageText = text.substring(lastIndex).trim();
  if (lastPageText) {
    pages.push(lastPageText);
  }

  // If no page markers found, treat entire text as one page
  if (pages.length === 0) {
    pages.push(text);
  }

  return pages;
}

/**
 * Group chunks by page number for better organization
 */
function groupChunksByPage(chunks: PageChunk[]): Record<number, PageChunk[]> {
  const grouped: Record<number, PageChunk[]> = {};

  chunks.forEach((chunk) => {
    if (!grouped[chunk.pageNumber]) {
      grouped[chunk.pageNumber] = [];
    }
    const pageChunks = grouped[chunk.pageNumber];
    if (pageChunks) {
      pageChunks.push(chunk);
    }
  });

  return grouped;
}

main();
