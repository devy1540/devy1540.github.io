import test from "node:test"
import assert from "node:assert/strict"
import { storyPath } from "../gitbook/story.ts"

test("GitBook and Pages accept a story ID, never a URL or extra parameters", () => {
  for (const value of [undefined, 42, "https://example.org", "components-a--b&path=/", "components-a--b#hash", "../patterns-a--b"]) {
    assert.equal(storyPath(value), null)
  }
  for (const [id, panel] of [["components-button--playground", "bottom"], ["foundations-design--color", "0"]]) {
    const path = storyPath("  " + id + "\n")
    const url = new URL(path, "https://dev.devy.dev")
    assert.equal(url.pathname, "/storybook/")
    assert.equal(url.searchParams.get("path"), "/story/" + id)
    assert.equal(url.searchParams.get("singleStory"), "true")
    assert.equal(url.searchParams.get("panel"), panel)
  }
})

test("GitBook routes only registered common examples to the profile site", () => {
  for (const id of ["cg-identity--markers", "cg-foundations--spacing", "cg-foundations--color", "cg-foundations--typography"]) {
    const url = new URL(storyPath(id), "https://dev.devy.dev")
    assert.equal(url.pathname, "/devy1540/")
    assert.equal(url.searchParams.get("path"), "/story/" + id)
    assert.equal(url.searchParams.get("panel"), "0")
  }
  for (const id of ["cg-identity--unknown", "cg-identity--markers&refId=blog", "blog_components-button--playground"]) {
    assert.equal(storyPath(id), null)
  }
})
