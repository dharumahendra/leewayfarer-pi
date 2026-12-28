"use client";

import { useRef, useState, type FormEvent } from "react";
import { addEntries, changeEntry, deleteEntry, fetchEntries } from "@/client/entries";
import { signInOrExplain } from "@/client/session";
import { jakartaDate } from "@/core/dates";
import { parseQuickEntry } from "@/core/quick-entry";
import { MAX_ENTRY_TEXT, type Entry, type EntryInput } from "@/entry";
import { translate, type Locale, type MessageKey, type Translate } from "@/i18n";
import { formatDate, formatIdr, formatNumber } from "@/i18n/format";
import { Gate } from "../_ui/gate";
import { useLocale } from "../_ui/locale";
import { Screen } from "../_ui/screen";
import { Tabs } from "../_ui/tabs";
import { EntryForm } from "./entry-form";

type Month = Awaited<ReturnType<typeof fetchEntries>>;

const explain = (): MessageKey => "entry.loadFailed";

/** S-03. The current month. Totals, other months, and recurring entries come with T-34. */
export function EntriesScreen() {
  const locale = useLocale();
  const t: Translate = (key, values) => translate(locale, key, values);
  return (
    <Gate
      locale={locale}
      t={t}
      texts={{ signIn: "entry.signIn", loading: "entry.loading" }}
      load={fetchEntries}
      explain={explain}
    >
      {(month, setMonth) => <Entries locale={locale} t={t} month={month} onChange={setMonth} />}
    </Gate>
  );
}

/** Newest day first. Entries of one day keep their order. */
const byDate = (list: Entry[], month: string) =>
  list.filter((entry) => entry.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));

function Entries(props: { locale: Locale; t: Translate; month: Month; onChange: (month: Month) => void }) {
  const { locale, t } = props;
  const { month, entries } = props.month;
  const today = jakartaDate(new Date());
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** What the last sentence added. Undo stays until the next one is saved. */
  const [added, setAdded] = useState<{ ids: string[]; guessed: string[] } | null>(null);
  const [undone, setUndone] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const running = useRef(false); // the buttons are disabled only after the next render

  const show = (list: Entry[]) => props.onChange({ month, entries: byDate(list, month) });

  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setProblem(null);
    const refused = await signInOrExplain();
    if (refused) setProblem(t(refused));
    else await action();
    setBusy(false);
    running.current = false;
  }

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    const parts = parseQuickEntry(text, locale);
    if (parts.length === 0) return;
    const read = parts.filter((part) => part.ok);
    const unread = parts.filter((part) => !part.ok);
    const complaint = unread
      .map((part) => t(part.reason === "too_large" ? "entry.tooLarge" : "entry.missing", { text: part.text }))
      .join(" ");
    if (read.length === 0) return setProblem(complaint);

    void run(async () => {
      try {
        const date = jakartaDate(new Date());
        const saved = await addEntries(
          read.map(({ type, amountIdr, category, note }) => ({ type, amountIdr, category, note, date })),
        );
        show([...saved.entries.toReversed(), ...entries]);
        setAdded({
          ids: saved.entries.map((entry) => entry.id),
          guessed: saved.entries.filter((_, index) => read[index]?.needsReview).map((entry) => entry.id),
        });
        setUndone(false);
        setText(unread.map((part) => part.text).join(", "));
        setProblem(complaint || null);
      } catch {
        setProblem(t("save.failed"));
      }
    });
  }

  const handleUndo = () =>
    run(async () => {
      const ids = added?.ids ?? [];
      const results = await Promise.allSettled(ids.map(deleteEntry));
      const left = ids.filter((_, index) => results[index]?.status === "rejected");
      show(entries.filter((entry) => !ids.includes(entry.id) || left.includes(entry.id)));
      setAdded(left.length > 0 ? { ids: left, guessed: [] } : null);
      setUndone(left.length === 0);
      if (left.length > 0) setProblem(t("saving.deleteFailed"));
    });

  async function change(action: () => Promise<Entry[]>, failed: MessageKey): Promise<MessageKey | null> {
    const refused = await signInOrExplain();
    if (refused) return refused;
    try {
      show(await action());
      return null;
    } catch {
      return failed;
    }
  }

  /** An entry that was changed or deleted by hand is no longer part of undo. */
  const forget = (id: string) =>
    setAdded((current) => {
      const ids = current?.ids.filter((other) => other !== id) ?? [];
      return current && ids.length > 0 ? { ids, guessed: current.guessed.filter((other) => other !== id) } : null;
    });

  const handleChange = (id: string, input: EntryInput) =>
    change(async () => {
      const { entry } = await changeEntry(id, input);
      forget(id);
      return entries.map((other) => (other.id === id ? entry : other));
    }, "save.failed");

  const handleDelete = (id: string) =>
    change(async () => {
      await deleteEntry(id);
      forget(id);
      return entries.filter((other) => other.id !== id);
    }, "saving.deleteFailed");

  const days = [...new Set(entries.map((entry) => entry.date))];

  return (
    <Screen locale={locale}>
      <section className="flex flex-col gap-3 px-4 pt-2 pb-6">
        <h1 className="text-[1.75rem] leading-tight font-bold">{t("tab.entries")}</h1>
        <form onSubmit={handleAdd} className="flex flex-col gap-2">
          <label htmlFor="quick-entry">{t("entry.label")}</label>
          <div className="flex gap-2">
            <input
              id="quick-entry"
              dir="auto"
              autoFocus
              autoComplete="off"
              enterKeyHint="done"
              maxLength={MAX_ENTRY_TEXT}
              placeholder={t("entry.placeholder")}
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="h-12 min-w-0 flex-1 rounded-md border border-line bg-white px-3 placeholder:text-line focus:outline-2 focus:outline-offset-1 focus:outline-deep"
            />
            <button
              type="submit"
              disabled={busy || text.trim() === ""}
              className="min-h-12 rounded-md bg-deep px-4 font-semibold text-white disabled:opacity-60"
            >
              {t("entry.add")}
            </button>
          </div>
          <p>{t("entry.hint")}</p>
        </form>
        <div role="status" className="flex flex-col gap-1 empty:hidden">
          {problem && <p className="font-semibold text-port">{problem}</p>}
          {undone && !added && <p>{t("entry.undone")}</p>}
          {added && (
            <div className="flex items-center justify-between gap-3">
              <p>{t("entry.saved", { count: formatNumber(locale, added.ids.length) })}</p>
              <button
                type="button"
                onClick={handleUndo}
                disabled={busy}
                className="min-h-11 px-2 font-semibold underline underline-offset-4 disabled:opacity-60"
              >
                {t("entry.undo")}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-5 px-4 pb-6">
        {days.length === 0 && <p>{t("entry.empty")}</p>}
        {days.map((day) => (
          <div key={day}>
            <h2 className="pb-1 font-semibold">{day === today ? t("entry.today") : formatDate(locale, day)}</h2>
            <ul>
              {entries
                .filter((entry) => entry.date === day)
                .map((entry) => (
                  <li key={entry.id} className="border-t border-strait py-2">
                    {editing === entry.id ? (
                      <EntryForm
                        locale={locale}
                        t={t}
                        initial={entry}
                        today={today}
                        onSave={(input) => handleChange(entry.id, input)}
                        onDelete={() => handleDelete(entry.id)}
                        onClose={() => setEditing(null)}
                      />
                    ) : (
                      <EntryRow
                        locale={locale}
                        t={t}
                        entry={entry}
                        guessed={added?.guessed.includes(entry.id) ?? false}
                        onEdit={() => setEditing(entry.id)}
                      />
                    )}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>
      <Tabs t={t} current="entries" />
    </Screen>
  );
}

function EntryRow(props: { locale: Locale; t: Translate; entry: Entry; guessed: boolean; onEdit: () => void }) {
  const { t, entry } = props;
  const kind = t(entry.type === "income" ? "entry.income" : `category.${entry.category}`);
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p dir="auto" className="font-semibold break-words">
          {entry.note || kind}
        </p>
        {entry.note && <p>{kind}</p>}
        {props.guessed && <p className="text-port">{t("entry.checkAgain")}</p>}
      </div>
      <p dir="ltr" className={`tabular-nums ${entry.type === "income" ? "font-semibold text-starboard" : ""}`}>
        {entry.type === "income" && "+"}
        {formatIdr(props.locale, entry.amountIdr)}
      </p>
      <button type="button" onClick={props.onEdit} className="min-h-11 min-w-11 underline underline-offset-4">
        {t("saving.edit")}
      </button>
    </div>
  );
}
