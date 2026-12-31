import { writeFile } from "node:fs/promises";
import { createApp, openApiDocument } from "../src/app";

// 문서를 만들 때는 DB를 쓰지 않는다.
const document = JSON.stringify(openApiDocument(createApp(undefined as never)));
await writeFile(
  new URL("../src/openapi.generated.ts", import.meta.url),
  `// npm run openapi로 만든다. 직접 고치지 않는다.\nexport default ${JSON.stringify(document)};\n`,
);
