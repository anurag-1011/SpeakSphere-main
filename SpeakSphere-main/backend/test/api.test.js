import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, mock, test } from "node:test";
import jwt from "jsonwebtoken";
import { StreamChat } from "stream-chat";

process.env.JWT_SECRET_KEY = "test-secret";
process.env.STREAM_URI = "test-key";
process.env.STREAM_SECRET = "test-stream-secret";

const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");
const { default: FriendRequest } = await import("../src/models/FriendRequest.js");

const me = new User({
  fullName: "Asha",
  email: "asha@example.com",
  password: "hashed-password",
});
const cookie = `jwt=${jwt.sign({ userId: me._id }, process.env.JWT_SECRET_KEY)}`;

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

beforeEach(() => {
  mock.method(console, "log", () => {});
  mock.method(console, "error", () => {});
  // never call the real Stream service
  mock.method(StreamChat.getInstance("test-key"), "upsertUsers", async () => {});
  mock.method(User, "findById", () => ({ select: async () => me }));
});
afterEach(() => mock.restoreAll());

const call = async (method, path, body, headers = { Cookie: cookie }) => {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
};

test("signup and login never return the password hash", async () => {
  mock.method(User, "create", async () => me);
  const find = mock.method(User, "findOne", async () => null);
  const signup = await call("POST", "/auth/signup", {
    fullName: "Asha",
    email: "asha@example.com",
    password: "secret1",
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.body.user.fullName, "Asha");
  assert.equal("password" in signup.body.user, false);

  find.mock.mockImplementation(async () => me);
  mock.method(me, "matchPassword", async () => true);
  const login = await call("POST", "/auth/login", {
    email: "asha@example.com",
    password: "secret1",
  });
  assert.equal(login.status, 200);
  assert.equal("password" in login.body.user, false);
});

test("suggested users come without email or password", async () => {
  let fields;
  mock.method(User, "find", () => ({
    select: async (value) => {
      fields = value.split(" ");
      return [];
    },
  }));
  assert.equal((await call("GET", "/users")).status, 200);
  assert.ok(fields.includes("fullName"));
  assert.ok(!fields.includes("email") && !fields.includes("password"));
});

test("onboarding changes only the profile fields", async () => {
  const update = mock.method(User, "findByIdAndUpdate", async () => me);
  const profile = {
    fullName: "Asha",
    bio: "Hello",
    nativeLanguage: "hindi",
    learningLanguage: "french",
    location: "Lucknow",
  };
  const res = await call("POST", "/auth/onboarding", {
    ...profile,
    email: "someone@else.com",
    password: "plain-text",
    friends: ["64b000000000000000000001"],
  });
  assert.equal(res.status, 200);
  assert.deepEqual(update.mock.calls[0].arguments[1], {
    ...profile,
    isOnboarded: true,
  });
});

test("a missing, broken or expired session is 401", async () => {
  const expired = jwt.sign({ userId: me._id }, "test-secret", { expiresIn: -1 });
  for (const headers of [
    {},
    { Cookie: "jwt=not-a-token" },
    { Cookie: `jwt=${expired}` },
  ]) {
    assert.equal((await call("GET", "/auth/me", undefined, headers)).status, 401);
  }
});

test("login refuses a query object in place of an email", async () => {
  const find = mock.method(User, "findOne", async () => null);
  const res = await call("POST", "/auth/login", {
    email: { $gt: "" },
    password: "secret1",
  });
  assert.equal(res.status, 400);
  assert.equal(find.mock.callCount(), 0);
});

test("logout clears the session cookie", async () => {
  const res = await call("POST", "/auth/logout");
  assert.match(res.headers.get("set-cookie"), /^jwt=;.*HttpOnly.*SameSite=Strict/i);
});

test("the sender is told when a friend request is accepted", async () => {
  const accepted = { _id: "r1", recipient: { fullName: "Bea" } };
  const find = mock.method(FriendRequest, "find", (query) => ({
    populate: async () => (query.status === "accepted" ? [accepted] : []),
  }));
  const res = await call("GET", "/users/friend-requests");
  assert.deepEqual(res.body, { incomingReqs: [], acceptedReqs: [accepted] });
  assert.deepEqual(find.mock.calls[1].arguments[0], {
    sender: me.id,
    status: "accepted",
  });
});
