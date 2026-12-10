import assert from "node:assert/strict";
import { test } from "node:test";

import { requesterFromMetadata } from "./requester.ts";

test("reads the requester an app names", () => {
  assert.deepEqual(
    requesterFromMetadata({
      requester_email: " jane@acme.example ",
      requester_name: "Jane\nDoe",
    }),
    { email: "jane@acme.example", name: "Jane Doe" },
  );
});

test("ignores a missing or unusable requester", () => {
  for (const metadata of [
    null,
    {},
    { requester_name: "Jane" },
    { requester_email: "a@b.example, evil@c.example", requester_name: "Jane" },
    { requester_email: "jane@acme.example", requester_name: "   " },
  ]) {
    assert.equal(requesterFromMetadata(metadata), null);
  }
});
