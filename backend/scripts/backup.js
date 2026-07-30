require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const backupFolder = path.join(
  __dirname,
  "..",
  "backups"
);

if (!fs.existsSync(backupFolder)) {
  fs.mkdirSync(
    backupFolder,
    { recursive: true }
  );
}

const timestamp = new Date()
  .toISOString()
  .replace(/[:.]/g, "-");

const backupFile = path.join(
  backupFolder,
  `himti-registration-${timestamp}.sql`
);

const databaseUrl = new URL(
  process.env.DATABASE_URL
);

const argumentsList = [
  "--host",
  databaseUrl.hostname,

  "--port",
  databaseUrl.port || "5432",

  "--username",
  decodeURIComponent(
    databaseUrl.username
  ),

  "--format",
  "plain",

  "--file",
  backupFile,

  databaseUrl.pathname.replace("/", ""),
];

const environment = {
  ...process.env,

  PGPASSWORD: decodeURIComponent(
    databaseUrl.password
  ),
};

execFile(
  "pg_dump",
  argumentsList,
  {
    env: environment,
  },
  (error) => {
    if (error) {
      console.error(
        "Database backup failed:",
        error.message
      );

      process.exitCode = 1;

      return;
    }

    console.log(
      `Backup created: ${backupFile}`
    );
  }
);