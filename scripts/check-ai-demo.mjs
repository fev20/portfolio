import assert from "node:assert/strict";

// The caller has already opened the deployed Miel page in Chromium.
export async function checkAiDemo(page) {
  const context = page.context();
  const root = new URL(".", page.url());
  const allowed = new Set(["worker.js", "lib/vault.js", "lib/firmware.js", "icon.svg"]);
  let unexpected = 0;
  const checkRequest = req => {
    const url = new URL(req.url());
    if (req.method() !== "GET" || req.postData() !== null || url.origin !== root.origin ||
        !url.pathname.startsWith(root.pathname) || !allowed.has(url.pathname.slice(root.pathname.length)) ||
        url.search) unexpected++;
  };
  await page.locator('[data-nav="vault"]').click();
  context.on("request", checkRequest);
  try {
    const picker = page.locator("#vault-files");
    await picker.setInputFiles({name:"large.md", mimeType:"text/markdown", buffer:Buffer.alloc(2*1024*1024+1)});
    await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("2 MiB"));
    assert(await page.locator("#busy").isHidden());
    await picker.setInputFiles({name:"invalid.md", mimeType:"text/markdown", buffer:Buffer.from([255,254])});
    await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("UTF-8"));
    await picker.setInputFiles({name:"sample.md", mimeType:"text/markdown", buffer:Buffer.from("# Note\n[[<fixture-tag>]]\n")});
    await page.locator("#issue-results").getByText("<fixture-tag>", {exact:true}).waitFor();
    await page.locator("#issue-search").fill("<fixture-tag>");
    assert.equal(await page.locator("#issue-results tbody tr").count(),1);
    assert.equal(await page.locator("fixture-tag").count(),0);

    await page.locator('[data-nav="ledger"]').click();
    await page.locator('[data-action="add-record"]').click();
    await page.locator('[name="title"]').fill("<ledger-tag>");
    await page.locator('[name="sourceLines"]').fill("Sample | file:///doc");
    await page.locator('#record-form [type="submit"]').click();
    await page.waitForFunction(() => document.getElementById("form-error").textContent.length > 0);
    await page.locator('[name="sourceLines"]').fill("Sample | https://example.test/docs");
    await page.locator('#record-form [type="submit"]').click();
    await page.locator("#ledger-results").getByRole("heading",{name:"<ledger-tag>"}).waitFor();
    assert.equal(await page.locator("ledger-tag").count(),0);

    await page.locator('[data-nav="firmware"]').click();
    await page.locator("#firmware-input").setInputFiles({name:"sample.bin", mimeType:"application/octet-stream", buffer:Buffer.from("<firm-tag>")});
    await page.locator("#hex-view").getByText("<firm-tag>", {exact:true}).waitFor();
    assert.equal(await page.locator("firm-tag").count(),0);
    await page.locator('[data-action="demo-firmware"]').click();
    await page.getByRole("heading",{name:"파일 비교 결과"}).waitFor();
    await page.getByText("헤더·데이터 CRC32 일치",{exact:true}).waitFor();
    await page.locator("#hex-offset").fill("0x100");
    await page.locator('[data-action="jump-hex"]').click();
    await page.waitForFunction(() => document.querySelector("#hex-view .offset")?.textContent === "0x00000100");
    assert(await page.locator("#busy").isHidden());
    assert.equal(unexpected,0,"Local analysis may request only static worker modules and the site icon, without a request body.");
  } finally {
    context.off("request",checkRequest);
  }
}
