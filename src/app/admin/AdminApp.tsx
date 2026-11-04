"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase-browser";
import { hasSupabase } from "@/lib/supabase-env";
import type { Post } from "@/lib/types";
import { LoginForm } from "./LoginForm";
import { MyPosts } from "./MyPosts";
import { PostEditor } from "./PostEditor";
import { Panel } from "./ui";

type View = { name: "add" } | { name: "list" } | { name: "edit"; post: Post };

export function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(hasSupabase);
  const [staffCheck, setStaffCheck] = useState<{
    uid: string;
    ok: boolean;
    error?: string;
  } | null>(null);
  const [recheck, setRecheck] = useState(0);
  const [view, setView] = useState<View>({ name: "add" });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!hasSupabase) return;
    const supabase = browserClient();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) =>
      setSession(s),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    browserClient()
      .rpc("is_staff")
      .then(({ data, error }) => {
        if (error) console.error("Staff check failed:", error);
        setStaffCheck({ uid: userId, ok: data === true, error: error?.message });
      });
  }, [userId, recheck]);
  const isStaff = staffCheck && staffCheck.uid === userId ? staffCheck.ok : null;

  async function logOut() {
    await browserClient().auth.signOut();
    setView({ name: "add" });
    setNotice("");
  }

  if (!hasSupabase) {
    return (
      <Panel title="Staff dashboard">
        <p>
          The website is not connected to Supabase yet. Add the keys to
          .env.local (see .env.example).
        </p>
      </Panel>
    );
  }

  if (checking || (session && isStaff === null)) {
    return <p className="text-lg" role="status">Loading…</p>;
  }

  if (!session) return <LoginForm />;

  if (!isStaff) {
    return (
      <Panel title="Staff dashboard">
        {staffCheck?.error ? (
          <p className="text-lg">
            We could not check the staff list. Please check your internet
            connection and press “Check again”.
            <span className="mt-2 block text-base">
              Technical details: {staffCheck.error}
            </span>
          </p>
        ) : (
          <p className="text-lg">
            This account is not on the staff list, so it cannot add posts.
          </p>
        )}
        <p className="mt-4 break-all">
          Logged in as <strong>{session.user.email}</strong>
          <span className="mt-1 block text-base">
            Account ID: {session.user.id}
          </span>
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStaffCheck(null);
              setRecheck((n) => n + 1);
            }}
          >
            Check again
          </button>
          <button type="button" className="btn btn-outline" onClick={logOut}>
            Log out
          </button>
        </div>
      </Panel>
    );
  }

  const tab = (name: "add" | "list", label: string) => {
    const active = view.name === name || (name === "list" && view.name === "edit");
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => {
          setNotice("");
          setView({ name } as View);
        }}
        className={`btn flex-1 ${active ? "" : "btn-outline"}`}
      >
        {label}
      </button>
    );
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[1.75rem] sm:text-4xl">Staff dashboard</h1>
        <button type="button" className="btn btn-outline" onClick={logOut}>
          Log out
        </button>
      </div>
      <p className="mt-2 break-all">Logged in as {session.user.email}</p>

      <div className="mt-8 flex gap-3">
        {tab("add", "Add Post")}
        {tab("list", "My Posts")}
      </div>

      {notice && (
        <p
          role="status"
          className="mt-6 rounded-2xl border-2 border-sky-ink p-4 text-lg font-bold"
        >
          {notice}
        </p>
      )}

      <div className="mt-8">
        {view.name === "add" && (
          <PostEditor
            key="new"
            onDone={(msg) => {
              setNotice(msg);
              setView({ name: "list" });
            }}
          />
        )}
        {view.name === "edit" && (
          <PostEditor
            key={view.post.id}
            post={view.post}
            onCancel={() => setView({ name: "list" })}
            onDone={(msg) => {
              setNotice(msg);
              setView({ name: "list" });
            }}
          />
        )}
        {view.name === "list" && (
          <MyPosts
            onEdit={(post) => {
              setNotice("");
              setView({ name: "edit", post });
            }}
            onNotice={setNotice}
          />
        )}
      </div>
    </div>
  );
}
