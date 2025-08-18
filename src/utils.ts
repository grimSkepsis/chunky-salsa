/**
 * Get command line arguments
 * @returns {Record<string, string | boolean>}
 */
export function getCommandLineArgs() {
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
