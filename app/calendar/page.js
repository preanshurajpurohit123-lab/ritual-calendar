'use client';

import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabaseClient';
import PhysicalPage from '@/components/PhysicalPage';

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const dowNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function pad(n) { return n < 10 ? '0' + n : '' + n; }
function keyFor(y, m, d) { return `${y}-${pad(m + 1)}-${pad(d)}`; }
function formatTime(t) {
  const [hStr, m] = t.split(':');
  let h = parseInt(hStr, 10);
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${ap}`;
}

export default function CalendarPage() {
  const router = useRouter();

  // #15: memoize supabase client — getSupabaseClient returns a singleton but
  // calling it each render still produces a new reference equality check
  // failure in useEffect dependency arrays; useMemo pins the reference.
  const supabase = useMemo(() => getSupabaseClient(), []);

  const [session, setSession] = useState(undefined); // undefined = checking, null = signed out
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const [habits, setHabits] = useState([]);
  const [completions, setCompletions] = useState({});
  const [reminders, setReminders] = useState({});
  const [activity, setActivity] = useState({});
  const [photos, setPhotos] = useState({});

  const [selectedDate, setSelectedDate] = useState(null);
  const [habitInput, setHabitInput] = useState('');
  const [remTime, setRemTime] = useState('09:00');
  const [remInput, setRemInput] = useState('');
  const [activityDraft, setActivityDraft] = useState('');
  const [saveHint, setSaveHint] = useState('Saved automatically');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [schemaNeeded, setSchemaNeeded] = useState(false);
  const [view, setView] = useState('today');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const avatarInputRef = useRef(null);
  // #13: removed unused photoInputRef — the label htmlFor="photoInput" is sufficient

  const missingEnv =
    !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // ---- auth ----
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => setSession(sess));
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (session === null && process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') router.replace('/login');
  }, [session, router]);

  const userId = session?.user?.id;
  const displayName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.email?.split('@')[0] ||
    'there';
  const avatarUrl = session?.user?.user_metadata?.avatar_url || '';

  // ---- grid geometry ----
  const gridCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const dayNum = i - firstDow + 1;
      let cellDate, cellMonth, cellYear, outside = false;
      if (dayNum < 1) {
        cellDate = daysInPrev + dayNum; cellMonth = viewMonth - 1; cellYear = viewYear; outside = true;
      } else if (dayNum > daysInMonth) {
        cellDate = dayNum - daysInMonth; cellMonth = viewMonth + 1; cellYear = viewYear; outside = true;
      } else {
        cellDate = dayNum; cellMonth = viewMonth; cellYear = viewYear;
      }
      if (cellMonth < 0)  { cellMonth = 11; cellYear -= 1; }
      if (cellMonth > 11) { cellMonth = 0;  cellYear += 1; }
      cells.push({ key: keyFor(cellYear, cellMonth, cellDate), date: cellDate, outside });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const rangeStart = gridCells[0]?.key;
  const rangeEnd = gridCells[gridCells.length - 1]?.key;
  const todayKey = keyFor(today.getFullYear(), today.getMonth(), today.getDate());

  // ---- load habits ----
  useEffect(() => {
    if (!userId) return;
    supabase
      .from('habits')
      .select('id, name')
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data) setHabits(data);
      });
  }, [userId, supabase]);

  // ---- load month data ----
  const loadMonthData = useCallback(async () => {
    if (!userId || !rangeStart || !rangeEnd) return;
    try {
      const [
        { data: comps, error: e1 },
        { data: rems,  error: e2 },
        { data: logs,  error: e3 },
        { data: pics,  error: e4 },
      ] = await Promise.all([
        supabase.from('habit_completions').select('habit_id, date, completed')
          .gte('date', rangeStart).lte('date', rangeEnd),
        supabase.from('reminders').select('id, date, time, text')
          .gte('date', rangeStart).lte('date', rangeEnd),
        supabase.from('activity_logs').select('date, note')
          .gte('date', rangeStart).lte('date', rangeEnd),
        supabase.from('activity_photos').select('id, date, url')
          .gte('date', rangeStart).lte('date', rangeEnd),
      ]);

      const firstError = e1 || e2 || e3 || e4;
      if (firstError) throw firstError;

      setLoadError('');
      setSchemaNeeded(false);

      const compMap = {};
      (comps || []).forEach((c) => { if (c.completed) compMap[`${c.habit_id}|${c.date}`] = true; });
      setCompletions(compMap);

      const remMap = {};
      (rems || []).forEach((r) => {
        if (!remMap[r.date]) remMap[r.date] = [];
        remMap[r.date].push(r);
      });
      setReminders(remMap);

      const actMap = {};
      (logs || []).forEach((l) => { actMap[l.date] = l.note; });
      setActivity(actMap);

      const picMap = {};
      (pics || []).forEach((p) => {
        if (!picMap[p.date]) picMap[p.date] = [];
        picMap[p.date].push(p);
      });
      setPhotos(picMap);
    } catch (err) {
      console.error('Failed to load calendar data:', err);
      const msg = err?.message || '';
      if (msg.includes('relation') || msg.includes('does not exist') || msg.includes('42P01')) {
        setSchemaNeeded(true);
        setLoadError('');
      } else {
        setSchemaNeeded(false);
        setLoadError(msg || 'Could not load calendar data. Please retry.');
      }
    }
  }, [userId, rangeStart, rangeEnd, supabase]);

  useEffect(() => { loadMonthData(); }, [loadMonthData]);

  // ---- derived: completion % per date ----
  function habitPct(dateKey) {
    if (habits.length === 0) return 0;
    let done = 0;
    habits.forEach((h) => { if (completions[`${h.id}|${dateKey}`]) done += 1; });
    return done / habits.length;
  }

  // ---- panel open/close ----
  function openPanel(dateKey) {
    setSelectedDate(dateKey);
    setActivityDraft(activity[dateKey] || '');
    setSaveHint('Saved automatically');
    setUploadError('');
  }
  function closePanel() {
    setSelectedDate(null);
    setUploadError('');
  }

  // #10: Close panel on Escape key
  useEffect(() => {
    if (!selectedDate) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') closePanel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- habits ----
  async function addHabit() {
    const name = habitInput.trim();
    if (!name || !userId) return;
    const { data, error } = await supabase
      .from('habits')
      .insert({ user_id: userId, name })
      .select('id, name')
      .single();
    if (!error && data) setHabits((prev) => [...prev, data]);
    setHabitInput('');
  }

  async function removeHabit(habitId) {
    await supabase.from('habits').delete().eq('id', habitId);
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  }

  async function toggleHabit(habitId, dateKey) {
    const currentlyDone = !!completions[`${habitId}|${dateKey}`];
    const next = !currentlyDone;
    setCompletions((prev) => ({ ...prev, [`${habitId}|${dateKey}`]: next }));
    const { error } = await supabase
      .from('habit_completions')
      .upsert(
        { user_id: userId, habit_id: habitId, date: dateKey, completed: next },
        { onConflict: 'habit_id,date' }
      );
    if (error) {
      console.error('Failed to save habit completion:', error);
      setCompletions((prev) => ({ ...prev, [`${habitId}|${dateKey}`]: currentlyDone }));
    }
  }

  // ---- reminders ----
  async function addReminder() {
    const text = remInput.trim();
    if (!text || !selectedDate || !userId) return;
    const { data, error } = await supabase
      .from('reminders')
      .insert({ user_id: userId, date: selectedDate, time: remTime, text })
      .select('id, date, time, text')
      .single();
    if (!error && data) {
      setReminders((prev) => ({
        ...prev,
        [selectedDate]: [...(prev[selectedDate] || []), data],
      }));
    }
    setRemInput('');
  }

  async function removeReminder(id) {
    await supabase.from('reminders').delete().eq('id', id);
    setReminders((prev) => ({
      ...prev,
      [selectedDate]: (prev[selectedDate] || []).filter((r) => r.id !== id),
    }));
  }

  // ---- activity note (debounced autosave) ----
  // #5: Use a ref to track whether the draft has been intentionally changed
  // by the user (not just initialised from openPanel). This prevents the
  // debounce from firing a spurious upsert on mount / panel open.
  const activityDraftInitRef = useRef(false);

  useEffect(() => {
    // Mark as uninitialised whenever the panel opens to a new date
    activityDraftInitRef.current = false;
  }, [selectedDate]);

  useEffect(() => {
    if (!selectedDate || !userId) return;
    // Skip the save triggered by the initial population from openPanel
    if (!activityDraftInitRef.current) {
      activityDraftInitRef.current = true;
      return;
    }
    setSaveHint('Saving…');
    const t = setTimeout(async () => {
      const { error } = await supabase
        .from('activity_logs')
        .upsert(
          { user_id: userId, date: selectedDate, note: activityDraft, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,date' }
        );
      if (error) {
        setSaveHint('Save failed — check console');
        console.error('Activity save error:', error);
      } else {
        setActivity((prev) => ({ ...prev, [selectedDate]: activityDraft }));
        setSaveHint('Saved automatically');
      }
    }, 600);
    return () => clearTimeout(t);
  }, [activityDraft, selectedDate, userId, supabase]);

  // ---- photos ----
  async function handlePhotoSelect(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selectedDate || !userId) return;
    setUploading(true);
    setUploadError('');
    let anyFailed = false;
    try {
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        if (file.size > 8 * 1024 * 1024) {
          setUploadError(`"${file.name}" is over 8 MB — skipped.`);
          anyFailed = true;
          continue;
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${userId}/${selectedDate}/${Date.now()}-${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from('photos')
          .upload(storagePath, file, { cacheControl: '3600', upsert: false });

        if (uploadErr) {
          console.error('Storage upload error:', uploadErr);
          if (uploadErr.message?.includes('Bucket not found') || uploadErr.statusCode === 404) {
            setUploadError('Storage bucket "photos" not found. Run supabase/schema.sql first.');
          } else if (uploadErr.statusCode === 403 || uploadErr.error === 'Unauthorized') {
            setUploadError('Upload permission denied. Check storage policies in schema.sql.');
          } else {
            setUploadError(`Upload failed: ${uploadErr.message || 'unknown error'}`);
          }
          anyFailed = true;
          continue;
        }

        const { data: pub } = supabase.storage.from('photos').getPublicUrl(storagePath);
        const { data, error: dbErr } = await supabase
          .from('activity_photos')
          .insert({ user_id: userId, date: selectedDate, url: pub.publicUrl })
          .select('id, date, url')
          .single();

        if (dbErr) {
          console.error('DB insert error:', dbErr);
          setUploadError(`Photo uploaded but record failed: ${dbErr.message}`);
          anyFailed = true;
        } else if (data) {
          setPhotos((prev) => ({
            ...prev,
            [selectedDate]: [...(prev[selectedDate] || []), { ...data, storagePath }],
          }));
        }
      }
    } catch (err) {
      console.error('Unexpected upload error:', err);
      setUploadError(`Unexpected error: ${err.message || 'check console'}`);
    } finally {
      setUploading(false);
      e.target.value = '';
      if (!anyFailed) setUploadError('');
    }
  }

  // #4: Also delete the file from Supabase storage, not just the DB row
  async function removePhoto(photo) {
    // Delete DB record first
    const { error: dbErr } = await supabase
      .from('activity_photos')
      .delete()
      .eq('id', photo.id);

    if (!dbErr) {
      // Derive the storage path from the public URL if storagePath isn't stored
      // Pattern: https://<project>.supabase.co/storage/v1/object/public/photos/<path>
      const storagePath = photo.storagePath || (() => {
        try {
          const url = new URL(photo.url);
          const marker = '/object/public/photos/';
          const idx = url.pathname.indexOf(marker);
          return idx !== -1 ? url.pathname.slice(idx + marker.length) : null;
        } catch { return null; }
      })();

      if (storagePath) {
        const { error: storageErr } = await supabase.storage
          .from('photos')
          .remove([storagePath]);
        if (storageErr) {
          // Non-fatal: the DB row is gone; log but don't block the UI update
          console.warn('Storage delete failed (orphan file):', storageErr.message);
        }
      }

      setPhotos((prev) => ({
        ...prev,
        [selectedDate]: (prev[selectedDate] || []).filter((p) => p.id !== photo.id),
      }));
    } else {
      console.error('Failed to delete photo record:', dbErr);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function handleAvatarSelect(e) {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    if (!file.type.startsWith('image/')) { e.target.value = ''; return; }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Avatar must be under 5 MB.');
      e.target.value = '';
      return;
    }
    setAvatarUploading(true);
    setAvatarError('');
    try {
      const ext = file.name.split('.').pop().replace(/[^a-zA-Z0-9]/g, '') || 'jpg';
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true });

      if (uploadErr) {
        if (uploadErr.message?.includes('Bucket not found') || uploadErr.statusCode === 404) {
          throw new Error('Storage bucket "avatars" not found. Run supabase/schema.sql first.');
        }
        throw uploadErr;
      }

      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      const { error: updateErr } = await supabase.auth.updateUser({
        data: { avatar_url: pub.publicUrl },
      });
      if (updateErr) throw updateErr;

      const { data } = await supabase.auth.getSession();
      setSession(data.session);
    } catch (err) {
      console.error('Avatar upload failed:', err);
      setAvatarError(err.message || 'Avatar upload failed — check console.');
    } finally {
      setAvatarUploading(false);
      e.target.value = '';
    }
  }

  // ---- render guards ----
  // #2: Full-page styled loading state instead of bare unstyled div
  if (session === undefined && process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') {
    return (
      <div style={fullPageStyle}>
        <span style={{ color: '#8a6b46', fontSize: 14, fontFamily: "'Inter', sans-serif" }}>
          Loading…
        </span>
      </div>
    );
  }
  if (!session && process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') return null; // redirecting to /login

  const supabaseProjectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace('.supabase.co', '')
    : null;
  const sqlEditorUrl = supabaseProjectUrl
    ? `https://supabase.com/dashboard/project/${supabaseProjectUrl.split('//')[1]}/sql/new`
    : 'https://supabase.com/dashboard';

  return (
    <div className="app">
      {missingEnv && (
        <div style={bannerStyles.warn}>
          Supabase isn&apos;t configured yet — copy <code>.env.local.example</code> to{' '}
          <code>.env.local</code> and restart the dev server.
        </div>
      )}

      {schemaNeeded && (
        <div style={bannerStyles.setup}>
          <strong>One-time setup needed:</strong> Database tables don&apos;t exist yet.{' '}
          <a href={sqlEditorUrl} target="_blank" rel="noopener noreferrer" style={bannerStyles.setupLink}>
            Open SQL Editor ↗
          </a>
          , paste <code>supabase/schema.sql</code>, and click Run. Then{' '}
          <button onClick={loadMonthData} style={bannerStyles.retryBtn}>Retry</button>.
        </div>
      )}

      {loadError && (
        <div style={bannerStyles.error} role="alert">
          {loadError}{' '}
          <button onClick={loadMonthData} style={bannerStyles.retryBtn}>Retry</button>
        </div>
      )}

      {avatarError && (
        <div style={bannerStyles.error} role="alert">
          Avatar: {avatarError}{' '}
          <button onClick={() => setAvatarError('')} style={bannerStyles.retryBtn}>✕</button>
        </div>
      )}

      <div className="topline">
        <div className="brand">
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            style={avatarStyles.avatarBtn}
            aria-label="Change avatar"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={displayName} style={avatarStyles.avatarImg} />
            ) : (
              <span aria-hidden="true" style={avatarStyles.avatarFallback}>
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
            {avatarUploading && (
              <span aria-hidden="true" style={avatarStyles.avatarSpinner}>…</span>
            )}
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            aria-hidden="true"
            tabIndex={-1}
            onChange={handleAvatarSelect}
          />
          <h1 style={{ textTransform: 'capitalize' }}>{displayName}</h1>
        </div>
        <button onClick={signOut} className="todayBtn" style={{ marginLeft: 'auto' }}>
          Sign out
        </button>
      </div>

      {view === 'today' ? (
        <PhysicalPage
          dayName={dowNames[today.getDay()]}
          dayNum={today.getDate()}
          monthLabel={`${monthNames[today.getMonth()]} ${today.getFullYear()}`}
          onOpenCalendar={() => setView('month')}
        />
      ) : (
        <>
          <div className="header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                className="navBtn"
                onClick={() => setView('today')}
                aria-label="Back to today's page"
              >
                ‹
              </button>
              <div className="monthTitle">
                {monthNames[viewMonth]} {viewYear}
              </div>
            </div>
            <div className="navGroup">
              <button
                className="todayBtn"
                onClick={() => { setViewMonth(today.getMonth()); setViewYear(today.getFullYear()); }}
              >
                Today
              </button>
              <button
                className="navBtn"
                aria-label="Previous month"
                onClick={() => setViewMonth((m) => {
                  if (m === 0) { setViewYear((y) => y - 1); return 11; }
                  return m - 1;
                })}
              >
                ‹
              </button>
              <button
                className="navBtn"
                aria-label="Next month"
                onClick={() => setViewMonth((m) => {
                  if (m === 11) { setViewYear((y) => y + 1); return 0; }
                  return m + 1;
                })}
              >
                ›
              </button>
            </div>
          </div>

          <div className="weekRow" role="row" aria-label="Days of week">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} role="columnheader" aria-label={d}>{d}</div>
            ))}
          </div>

          <div className="grid" role="grid" aria-label="Calendar">
            {gridCells.map((cell) => {
              const pct = habitPct(cell.key);
              const remCount = (reminders[cell.key] || []).length;
              const note = activity[cell.key];
              return (
                <div
                  key={cell.key}
                  role="gridcell"
                  tabIndex={cell.outside ? -1 : 0}
                  aria-label={`${cell.key}${remCount ? `, ${remCount} reminder${remCount > 1 ? 's' : ''}` : ''}`}
                  aria-pressed={cell.key === selectedDate}
                  className={
                    'cell' +
                    (cell.outside ? ' outside' : '') +
                    (cell.key === todayKey ? ' today' : '') +
                    (cell.key === selectedDate ? ' selected' : '')
                  }
                  onClick={() => openPanel(cell.key)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPanel(cell.key); } }}
                  style={{ '--pct': String(pct) }}
                >
                  <div className="cellTop">
                    <span className="dateNum">{cell.date}</span>
                    <span className="ring" aria-hidden="true" />
                  </div>
                  <div className="cellFoot">
                    {remCount > 0 && (
                      <>
                        <span className="remDot" aria-hidden="true" />
                        <span className="remCount" aria-hidden="true">{remCount}</span>
                      </>
                    )}
                  </div>
                  {/* Activity note preview removed — only visible inside the day panel */}
                </div>
              );
            })}
          </div>
        </>
      )}

      {selectedDate && (() => {
        const [y, m, d] = selectedDate.split('-').map(Number);
        const dow = new Date(y, m - 1, d).getDay();
        const dayReminders = [...(reminders[selectedDate] || [])].sort((a, b) => a.time.localeCompare(b.time));
        const dayPhotos = photos[selectedDate] || [];
        const panelId = 'day-panel';
        return (
          <>
            <div className="overlay open" onClick={closePanel} aria-hidden="true" />
            <div
              className="panel open"
              role="dialog"
              aria-modal="true"
              aria-labelledby={panelId}
            >
              <div className="panelHead">
                <div>
                  <div id={panelId} className="panelDate">{monthNames[m - 1]} {d}, {y}</div>
                  <div className="panelDow">{dowNames[dow]}</div>
                </div>
                <button className="closeBtn" onClick={closePanel} aria-label="Close panel">✕</button>
              </div>

              {/* Habits */}
              <section className="section" aria-label="Daily habits">
                <div className="sectionHead">
                  <div className="sectionTitle">Daily habits</div>
                </div>
                {habits.length === 0 && (
                  <div className="empty">No habits yet — add one below.</div>
                )}
                {habits.map((h) => {
                  const checked = !!completions[`${h.id}|${selectedDate}`];
                  return (
                    <div className="habitRow" key={h.id}>
                      <div
                        role="checkbox"
                        aria-checked={checked}
                        tabIndex={0}
                        className={'habitCheck' + (checked ? ' checked' : '')}
                        onClick={() => toggleHabit(h.id, selectedDate)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleHabit(h.id, selectedDate); } }}
                      />
                      <div className={'habitLabel' + (checked ? ' checked' : '')}>{h.name}</div>
                      <button
                        className="habitDel"
                        aria-label={`Remove habit "${h.name}"`}
                        onClick={() => removeHabit(h.id)}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
                <div className="addRow">
                  <input
                    type="text"
                    placeholder="Add a habit, e.g. Read 10 pages"
                    aria-label="New habit name"
                    value={habitInput}
                    onChange={(e) => setHabitInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addHabit()}
                  />
                  <button className="addBtn" onClick={addHabit}>Add</button>
                </div>
              </section>

              {/* Reminders */}
              <section className="section" aria-label="Reminders">
                <div className="sectionHead">
                  <div className="sectionTitle">Reminders</div>
                </div>
                {dayReminders.length === 0 && (
                  <div className="empty">No reminders for this day.</div>
                )}
                {dayReminders.map((r) => (
                  <div className="remRow" key={r.id}>
                    <div className="remTime">{formatTime(r.time)}</div>
                    <div className="remText">{r.text}</div>
                    <button
                      className="remDel"
                      aria-label={`Remove reminder: ${r.text}`}
                      onClick={() => removeReminder(r.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <div className="remAddRow">
                  <input
                    type="time"
                    value={remTime}
                    aria-label="Reminder time"
                    onChange={(e) => setRemTime(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Remind me to..."
                    aria-label="Reminder text"
                    value={remInput}
                    onChange={(e) => setRemInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addReminder()}
                  />
                </div>
                <div className="addRow" style={{ marginTop: 8 }}>
                  <button
                    className="addBtn"
                    style={{ width: '100%', textAlign: 'center' }}
                    onClick={addReminder}
                  >
                    Add reminder
                  </button>
                </div>
              </section>

              {/* Activity log */}
              <section className="section" aria-label="Activity log">
                <div className="sectionHead">
                  <div className="sectionTitle">Activity log</div>
                </div>
                <textarea
                  className="activityBox"
                  placeholder="What did you do today?"
                  aria-label="Activity notes"
                  value={activityDraft}
                  onChange={(e) => setActivityDraft(e.target.value)}
                />
                <div className="saveHint" aria-live="polite">{saveHint}</div>

                {uploadError && (
                  <div style={panelStyles.uploadErr} role="alert">
                    {uploadError}{' '}
                    <button
                      onClick={() => setUploadError('')}
                      style={panelStyles.uploadErrClose}
                      aria-label="Dismiss error"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div className="photoStrip">
                  {dayPhotos.map((p) => (
                    <div className="photoThumb" key={p.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="Activity photo" />
                      <button
                        className="photoDel"
                        aria-label="Remove photo"
                        onClick={() => removePhoto(p)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <label
                  className="photoAddBtn"
                  htmlFor="photoInput"
                  style={uploading ? { opacity: 0.6, cursor: 'default', pointerEvents: 'none' } : {}}
                >
                  {uploading ? 'Uploading…' : '📎 Add photo'}
                </label>
                <input
                  type="file"
                  id="photoInput"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handlePhotoSelect}
                />
              </section>
            </div>
          </>
        );
      })()}
    </div>
  );
}

// #2: Styled full-page loading state matching the paper texture
const fullPageStyle = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundImage:
    "linear-gradient(rgba(210,199,171,0.5),rgba(210,199,171,0.5)),url('/paper-texture.png')",
  backgroundRepeat: 'repeat,repeat',
  backgroundSize: 'auto,520px 520px',
  backgroundBlendMode: 'normal,multiply',
  backgroundColor: '#e9e1cd',
};

const avatarStyles = {
  avatarBtn: {
    position: 'relative',
    width: 30,
    height: 30,
    borderRadius: '50%',
    border: '1px solid rgba(90,68,38,0.25)',
    background: 'conic-gradient(#b5652b 0deg, #7d5a35 180deg, #b5652b 360deg)',
    cursor: 'pointer',
    padding: 0,
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 'none',
  },
  avatarImg: { width: '100%', height: '100%', objectFit: 'cover' },
  avatarFallback: { color: '#fdf8ec', fontSize: 13, fontWeight: 700 },
  avatarSpinner: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(60,40,20,0.5)',
    color: '#fdf8ec',
    fontSize: 11,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};

const panelStyles = {
  uploadErr: {
    background: '#f3d9d1',
    color: '#7a2f1c',
    fontSize: 12,
    padding: '6px 10px',
    borderRadius: 6,
    marginBottom: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  uploadErrClose: {
    background: 'transparent',
    border: 'none',
    color: '#7a2f1c',
    cursor: 'pointer',
    fontSize: 12,
    padding: 0,
    flex: 'none',
  },
};

const bannerStyles = {
  warn: {
    background: '#f4e0c4',
    color: '#5c4a2e',
    fontSize: 12.5,
    padding: '8px 16px',
    textAlign: 'center',
    borderBottom: '1px solid rgba(90,68,38,0.2)',
    lineHeight: 1.5,
  },
  setup: {
    background: '#fdf3e3',
    color: '#5c3d11',
    fontSize: 12.5,
    padding: '10px 16px',
    textAlign: 'center',
    borderBottom: '1px solid rgba(160,100,30,0.25)',
    lineHeight: 1.6,
  },
  setupLink: {
    color: '#b5652b',
    fontWeight: 600,
    textDecoration: 'underline',
  },
  error: {
    background: '#f3d9d1',
    color: '#7a2f1c',
    fontSize: 12.5,
    padding: '8px 16px',
    textAlign: 'center',
    borderBottom: '1px solid rgba(122,47,28,0.2)',
    lineHeight: 1.5,
  },
  retryBtn: {
    marginLeft: 8,
    background: 'transparent',
    border: '1px solid currentColor',
    color: 'inherit',
    borderRadius: 6,
    padding: '2px 8px',
    fontSize: 11.5,
    cursor: 'pointer',
  },
};
