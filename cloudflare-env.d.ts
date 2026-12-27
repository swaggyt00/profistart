declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    PROFISTART_OWNER?: string;
    BUCKET?: R2Bucket;
  }
}
