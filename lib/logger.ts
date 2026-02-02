/**
 * Shared logging utilities for RAG pipelines
 */

export interface LoggerConfig {
  verbose?: boolean;
  prefix?: string;
}

const DEFAULT_CONFIG: Required<LoggerConfig> = {
  verbose: true,
  prefix: '',
};

export class Logger {
  private config: Required<LoggerConfig>;

  constructor(config: LoggerConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /** Log a message (respects verbose setting) */
  log(message: string): void {
    if (this.config.verbose) {
      const prefix = this.config.prefix ? `[${this.config.prefix}] ` : '';
      console.log(`${prefix}${message}`);
    }
  }

  /** Always log (ignores verbose setting) */
  always(message: string): void {
    const prefix = this.config.prefix ? `[${this.config.prefix}] ` : '';
    console.log(`${prefix}${message}`);
  }

  /** Log a section header */
  section(title: string, width = 60): void {
    this.always('\n' + '='.repeat(width));
    this.always(title);
    this.always('='.repeat(width));
  }

  /** Log a subsection divider */
  divider(width = 60): void {
    this.always('-'.repeat(width));
  }

  /** Log a blank line */
  blank(): void {
    this.always('');
  }

  /** Create a child logger with a prefix */
  child(prefix: string): Logger {
    return new Logger({
      ...this.config,
      prefix: this.config.prefix ? `${this.config.prefix}:${prefix}` : prefix,
    });
  }

  /** Set verbose mode */
  setVerbose(verbose: boolean): void {
    this.config.verbose = verbose;
  }
}

/** Format sources for display */
export function formatSources(sources: Array<{ chunk: { documentId: string }; score: number }>): string {
  if (sources.length === 0) return 'None';
  return sources.map((s) => `${s.chunk.documentId} (${(s.score * 100).toFixed(1)}%)`).join(', ');
}

/** Format duration in ms */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/** Default logger instance */
export const logger = new Logger();
