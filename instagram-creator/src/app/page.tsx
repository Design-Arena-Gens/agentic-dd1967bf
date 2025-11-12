"use client";

import {
  ChangeEvent,
  FormEvent,
  type ComponentType,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivitySquare,
  BadgeCheck,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CopyCheck,
  Download,
  Flame,
  Layers,
  LineChart,
  Loader2,
  MessageCircle,
  Plus,
  Rocket,
  Send,
  Settings,
  Share2,
  Sparkles,
  Tag,
  Users2,
} from "lucide-react";
import { format, isBefore, isToday, parseISO } from "date-fns";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";

type ContentType = "Post" | "Reel" | "Story" | "Carousel";
type ContentStatus = "draft" | "scheduled" | "published";

type ContentItem = {
  id: string;
  title: string;
  caption: string;
  contentType: ContentType;
  hashtags: string[];
  campaign?: string;
  cover?: string;
  schedule: string;
  status: ContentStatus;
  insights: {
    reach: number;
    engagement: number;
    saves: number;
    comments: number;
  };
  notes?: string;
  collaborators: string[];
};

type LibraryAsset = {
  id: string;
  label: string;
  category: "photo" | "video" | "template" | "audio";
  palette: string;
  usage: number;
  tags: string[];
};

type AutomationRecipe = {
  id: string;
  name: string;
  description: string;
  active: boolean;
  metric: string;
};

const STORAGE_KEY = "instastudio-content";

const defaultPosts: ContentItem[] = [
  {
    id: "welcome-post",
    title: "Creator Studio Launch",
    caption:
      "We just launched our new Instagram Content Studio. Swipe through to explore all-new workflows, analytics, and automation!",
    contentType: "Carousel",
    hashtags: ["#socialmedia", "#contentworkflow", "#instagramtips"],
    campaign: "Platform Launch",
    schedule: new Date().toISOString(),
    status: "scheduled",
    insights: { reach: 12800, engagement: 8.2, saves: 421, comments: 96 },
    notes: "Finalize final slide copy and add CTA sticker",
    collaborators: ["Ava", "Jon"],
    cover:
      "linear-gradient(135deg, rgba(99,102,241,0.9), rgba(14,165,233,0.8))",
  },
  {
    id: "reel-boost",
    title: "Vertical Video Masterclass",
    caption:
      "Three rapid-fire hooks to boost view retention on Instagram Reels. Drop your favourite in the comments!",
    contentType: "Reel",
    hashtags: ["#reeltips", "#videoediting", "#growth"],
    schedule: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    status: "published",
    insights: { reach: 48200, engagement: 12.4, saves: 983, comments: 312 },
    collaborators: ["Li"],
    cover: "linear-gradient(135deg, rgba(236,72,153,0.9), rgba(249,115,22,0.9))",
  },
  {
    id: "story-series",
    title: "Story Series: Behind the Scenes",
    caption: "Day-in-the-life story board with motion overlays and CTA sticker",
    contentType: "Story",
    hashtags: ["#bts", "#creatorlife"],
    schedule: new Date(Date.now() + 1000 * 60 * 60 * 26).toISOString(),
    status: "draft",
    insights: { reach: 0, engagement: 0, saves: 0, comments: 0 },
    notes: "Need vertical crop for clip 02",
    collaborators: ["Mia"],
    cover: "linear-gradient(135deg, rgba(34,211,238,0.9), rgba(59,130,246,0.9))",
  },
];

const defaultAssets: LibraryAsset[] = [
  {
    id: "asset-gradient-1",
    label: "Sunrise Studio Shot",
    category: "photo",
    palette: "linear-gradient(135deg,#fbd38d,#f97316)",
    usage: 6,
    tags: ["behind-the-scenes", "warm", "brand"],
  },
  {
    id: "asset-gradient-2",
    label: "Hook Templates",
    category: "template",
    palette: "linear-gradient(135deg,#6366f1,#a855f7)",
    usage: 11,
    tags: ["carousel", "copy", "launch"],
  },
  {
    id: "asset-gradient-3",
    label: "Reel B-Roll Pack",
    category: "video",
    palette: "linear-gradient(135deg,#0ea5e9,#22d3ee)",
    usage: 4,
    tags: ["reel", "b-roll", "motion"],
  },
  {
    id: "asset-gradient-4",
    label: "CTA Stickers",
    category: "template",
    palette: "linear-gradient(135deg,#f43f5e,#fb7185)",
    usage: 16,
    tags: ["story", "cta", "overlay"],
  },
];

const defaultAutomations: AutomationRecipe[] = [
  {
    id: "auto-ideas",
    name: "Daily Trend Scan",
    description: "Import trending audio & hashtags every morning at 8:00 AM",
    active: true,
    metric: "Updated 12m ago",
  },
  {
    id: "auto-boost",
    name: "Engagement Booster",
    description: "Auto-reply with saved responses for comments under 2h",
    active: true,
    metric: "Avg response 14m",
  },
  {
    id: "auto-sync",
    name: "Cross-post to Threads",
    description: "Duplicate reels to Threads with reformatted copy",
    active: false,
    metric: "Set to draft",
  },
];

const ideaPrompts = [
  "Behind-the-scenes timelapse with voiceover Q&A",
  "Mini carousel: 3 myths vs facts about your niche",
  "Transformation reel using trending transition",
  "Story poll asking for next tutorial topic",
  "Creator toolkit breakdown with affiliate shoutout",
];

const hashtagPlaylists = [
  {
    title: "Creator Growth",
    tags: ["#contentcreator", "#creatorcommunity", "#digitalstudio", "#reeltips"],
  },
  {
    title: "Launch Momentum",
    tags: ["#productdrop", "#launchstrategy", "#buildinpublic", "#startuptools"],
  },
  {
    title: "Education & Tips",
    tags: ["#instagramtips", "#learnoninstagram", "#marketingmindset", "#socialstrategy"],
  },
];

export default function Home() {
  const [content, setContent] = useState<ContentItem[]>(() => {
    if (typeof window === "undefined") {
      return defaultPosts;
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultPosts;
    try {
      return JSON.parse(stored) as ContentItem[];
    } catch (error) {
      console.error("Failed to parse stored content", error);
      return defaultPosts;
    }
  });
  const [assets] = useState<LibraryAsset[]>(defaultAssets);
  const [automations, setAutomations] = useState<AutomationRecipe[]>(
    defaultAutomations,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [selectedHashtags, setSelectedHashtags] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = window.setTimeout(() => {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
      setIsSaving(false);
    }, 300);

    return () => window.clearTimeout(id);
  }, [content]);

  const commitContentUpdate = (
    updater: (prev: ContentItem[]) => ContentItem[],
  ) => {
    setIsSaving(true);
    setContent(updater);
  };

  const stats = useMemo(() => {
    const published = content.filter((item) => item.status === "published");
    const totals = published.reduce(
      (acc, item) => {
        acc.reach += item.insights.reach;
        acc.engagement += item.insights.engagement;
        acc.saves += item.insights.saves;
        acc.comments += item.insights.comments;
        return acc;
      },
      { reach: 0, engagement: 0, saves: 0, comments: 0 },
    );

    const scheduledCount = content.filter(
      (item) => item.status === "scheduled",
    ).length;

    return {
      reach: totals.reach,
      engagementRate:
        published.length > 0
          ? (totals.engagement / published.length).toFixed(1)
          : "0.0",
      saves: totals.saves,
      comments: totals.comments,
      scheduledCount,
    };
  }, [content]);

  const upcoming = useMemo(
    () =>
      [...content]
        .filter((item) => item.status !== "published")
        .sort((a, b) =>
          new Date(a.schedule).getTime() - new Date(b.schedule).getTime(),
        )
        .slice(0, 6),
    [content],
  );

  const contentByStatus = useMemo(
    () => ({
      draft: content.filter((item) => item.status === "draft"),
      scheduled: content.filter((item) => item.status === "scheduled"),
      published: content.filter((item) => item.status === "published"),
    }),
    [content],
  );

  const handleCreateContent = (item: Omit<ContentItem, "id">) => {
    commitContentUpdate((prev) => [{ ...item, id: crypto.randomUUID() }, ...prev]);
  };

  const handleStatusChange = (id: string, status: ContentStatus) => {
    commitContentUpdate((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  };

  const handleDuplicate = (id: string) => {
    commitContentUpdate((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;
      const clone: ContentItem = {
        ...target,
        id: crypto.randomUUID(),
        status: "draft",
        title: `${target.title} (Copy)`
          .replace(/\s+\(Copy\)$/i, "")
          .trim() + " (Copy)",
      };
      return [clone, ...prev];
    });
  };

  const handleRemove = (id: string) => {
    commitContentUpdate((prev) => prev.filter((item) => item.id !== id));
  };

  const handleHashtagToggle = (tag: string) => {
    setSelectedHashtags((prev) =>
      prev.includes(tag)
        ? prev.filter((item) => item !== tag)
        : [...prev, tag],
    );
  };

  const updateAutomation = (id: string) => {
    setAutomations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item,
      ),
    );
  };

  return (
    <div className="min-h-screen w-full bg-transparent pb-16">
      <div className="mx-auto flex max-w-[1300px] flex-col gap-6 px-6 py-10">
        <TopBar isSaving={isSaving} />
        <StatsGrid stats={stats} />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_1fr]">
          <div className="flex flex-col gap-6">
            <Composer
              onCreate={handleCreateContent}
              selectedHashtags={selectedHashtags}
              clearHashtags={() => setSelectedHashtags([])}
            />
            <Pipeline
              contentByStatus={contentByStatus}
              onStatusChange={handleStatusChange}
              onDuplicate={handleDuplicate}
              onRemove={handleRemove}
            />
            <CalendarPanel upcoming={upcoming} />
          </div>

          <aside className="flex min-h-full flex-col gap-6">
            <InsightsPanel content={content} />
            <IdeasPanel
              prompts={ideaPrompts}
              onUsePrompt={(prompt) =>
                handleCreateContent({
                  title: prompt.slice(0, 40),
                  caption: `${prompt}. Draft generated from quick prompt.`,
                  contentType: "Post",
                  hashtags: selectedHashtags,
                  schedule: new Date().toISOString(),
                  status: "draft",
                  insights: {
                    reach: 0,
                    engagement: 0,
                    saves: 0,
                    comments: 0,
                  },
                  collaborators: ["AI Draft"],
                })
              }
            />
            <HashtagPlaylists
              playlists={hashtagPlaylists}
              selected={selectedHashtags}
              onToggle={handleHashtagToggle}
            />
            <AssetLibrary assets={assets} />
            <AutomationPanel
              automations={automations}
              onToggle={updateAutomation}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}

function TopBar({ isSaving }: { isSaving: boolean }) {
  return (
    <header className="sticky top-0 z-30 -mx-6 flex flex-wrap items-center gap-4 rounded-3xl bg-white/70 px-6 py-4 shadow-sm ring-1 ring-slate-200/60 backdrop-blur">
      <div className="flex flex-1 flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 rounded-full bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-600">
          <Sparkles className="size-4" />
          <span>InstaStudio</span>
          <ChevronRight className="size-4" />
          <span className="text-slate-500">Content Workspace</span>
        </div>
        <div className="flex h-11 flex-1 items-center rounded-full border border-slate-200 bg-white px-4 text-sm text-slate-500 shadow-sm">
          <input
            placeholder="Search assets, posts, collaborators..."
            className="h-full w-full bg-transparent focus:outline-none"
          />
          <kbd className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">
            /
          </kbd>
        </div>
      </div>

      <div className="flex flex-none items-center gap-3 text-sm">
        <StatusPill
          icon={isSaving ? Loader2 : BadgeCheck}
          label={isSaving ? "Syncing workspace" : "Workspace synced"}
          tone={isSaving ? "amber" : "emerald"}
          spinning={isSaving}
        />
        <button className="flex h-11 items-center gap-2 rounded-full border border-slate-200 px-4 font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900">
          <Share2 className="size-4" />
          Share
        </button>
        <button className="flex h-11 items-center gap-2 rounded-full bg-slate-900 px-5 font-semibold text-white transition hover:bg-slate-800">
          <Download className="size-4" />
          Export
        </button>
        <div className="flex items-center -space-x-2">
          {["/team-ava.png", "/team-li.png", "/team-mia.png"].map((src, i) => (
            <div
              key={src}
              style={{ zIndex: 10 - i }}
              className="flex size-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-indigo-500 to-purple-500 text-sm font-semibold text-white shadow-sm"
            >
              {src === "/team-ava.png" ? "A" : src === "/team-li.png" ? "L" : "M"}
            </div>
          ))}
          <button className="flex size-10 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400 transition hover:border-slate-400 hover:text-slate-500">
            <Plus className="size-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

function StatusPill({
  icon: Icon,
  label,
  tone,
  spinning,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  tone: "emerald" | "amber" | "slate";
  spinning?: boolean;
}) {
  const toneMap = {
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${toneMap[tone]}`}
    >
      <Icon className={clsx("size-3.5", spinning && "animate-spin")}></Icon>
      {label}
    </div>
  );
}

function StatsGrid({
  stats,
}: {
  stats: {
    reach: number;
    engagementRate: string;
    saves: number;
    comments: number;
    scheduledCount: number;
  };
}) {
  const items = [
    {
      label: "Audience reach",
      value: stats.reach.toLocaleString(),
      delta: "+18.2%",
      icon: Rocket,
      gradient: "from-indigo-500 to-sky-500",
    },
    {
      label: "Avg engagement",
      value: `${stats.engagementRate}%`,
      delta: "+6.4%",
      icon: LineChart,
      gradient: "from-purple-500 to-fuchsia-500",
    },
    {
      label: "Saves generated",
      value: stats.saves.toLocaleString(),
      delta: "+12.1%",
      icon: Layers,
      gradient: "from-emerald-500 to-teal-500",
    },
    {
      label: "Upcoming publishes",
      value: stats.scheduledCount,
      delta: "Next 7 days",
      icon: CalendarClock,
      gradient: "from-amber-500 to-orange-500",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <article
          key={item.label}
          className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-white px-5 py-6 shadow-sm"
        >
          <div
            className={`absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br opacity-30 ${item.gradient}`}
          />
          <div className="flex items-center justify-between">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-indigo-600">
              <item.icon className="size-5" />
            </div>
            <span className="text-sm font-semibold text-indigo-500">
              {item.delta}
            </span>
          </div>
          <p className="mt-6 text-3xl font-semibold text-slate-900">
            {item.value}
          </p>
          <p className="mt-1 text-sm text-slate-500">{item.label}</p>
        </article>
      ))}
    </section>
  );
}

function Composer({
  onCreate,
  selectedHashtags,
  clearHashtags,
}: {
  onCreate: (item: Omit<ContentItem, "id">) => void;
  selectedHashtags: string[];
  clearHashtags: () => void;
}) {
  const [caption, setCaption] = useState("");
  const [title, setTitle] = useState("");
  const [contentType, setContentType] = useState<ContentType>("Post");
  const [schedule, setSchedule] = useState(() =>
    new Date(Date.now() + 1000 * 60 * 60 * 6).toISOString().slice(0, 16),
  );
  const [campaign, setCampaign] = useState("Growth Sprints");
  const [notes, setNotes] = useState("");
  const [cover, setCover] = useState<string | undefined>();
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    setIsUploading(true);
    reader.onloadend = () => {
      setCover(reader.result as string);
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!caption.trim()) return;

    onCreate({
      title: title || `${contentType} Draft ${format(new Date(), "MMM d")}`,
      caption,
      contentType,
      hashtags: selectedHashtags,
      campaign,
      cover,
      schedule: new Date(schedule).toISOString(),
      status: "draft",
      insights: { reach: 0, engagement: 0, saves: 0, comments: 0 },
      notes,
      collaborators: ["You"],
    });

    setCaption("");
    setTitle("");
    setNotes("");
    clearHashtags();
  };

  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Compose new content
          </h2>
          <p className="text-sm text-slate-500">
            Draft, collaborate, and schedule Instagram posts with instant preview.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
            <Sparkles className="size-3 text-indigo-500" />
            AI assist ready
          </div>
          <button className="flex items-center gap-1 rounded-full px-3 py-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
            <Settings className="size-3.5" />
            Workflow
          </button>
        </div>
      </header>

      <form className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_1fr]" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium text-slate-700">
              Campaign title
            </label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Instagram strategy sprint, launch recap..."
              className="h-11 rounded-2xl border border-slate-200 bg-slate-50/50 px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white"
            />
          </div>

          <div className="grid gap-2">
            <label className="flex items-center justify-between text-sm font-medium text-slate-700">
              Script & caption
              <span className="text-xs font-semibold text-slate-400">
                {caption.length} / 2,200
              </span>
            </label>
            <textarea
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Hook, story, CTA. Use /// for slide breaks."
              className="min-h-[140px] rounded-2xl border border-slate-200 bg-white/60 px-4 py-3 text-sm leading-relaxed text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white"
              maxLength={2200}
            />
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium text-slate-700">
              Creative notes
            </label>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Shot list, motion overlays, collaborator notes…"
              className="min-h-[90px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 outline-none transition focus:border-indigo-300 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Format
              </label>
              <div className="flex gap-2">
                {["Post", "Reel", "Story", "Carousel"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setContentType(type as ContentType)}
                    className={twMerge(
                      "flex-1 rounded-2xl border px-3 py-2 text-sm font-semibold transition",
                      contentType === type
                        ? "border-indigo-300 bg-indigo-50 text-indigo-600"
                        : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700",
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Campaign
              </label>
              <div className="relative">
                <select
                  value={campaign}
                  onChange={(event) => setCampaign(event.target.value)}
                  className="h-11 w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition focus:border-indigo-300"
                >
                  <option>Growth Sprints</option>
                  <option>Launch Momentum</option>
                  <option>Community Stories</option>
                  <option>Creator Partnerships</option>
                </select>
                <ChevronRight className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 rotate-90 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="grid flex-1 gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Publish window
              </label>
              <input
                type="datetime-local"
                value={schedule}
                onChange={(event) => setSchedule(event.target.value)}
                className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition focus:border-indigo-300"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Selected tags
              </label>
              <div className="min-h-[44px] rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 px-3 py-2 text-sm text-indigo-600">
                {selectedHashtags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedHashtags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-500 shadow-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs font-medium text-indigo-300">
                    Choose hashtags in the playlists
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300/80 bg-slate-50 px-4 py-3 text-sm text-slate-500">
            <div className="flex size-12 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
              {isUploading ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Camera className="size-5" />
              )}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-slate-700">Cover & media</p>
              <p className="text-xs text-slate-500">
                Upload vertical video thumbnail or attach storyboard assets.
              </p>
              {cover && (
                <div className="mt-2 h-28 w-full overflow-hidden rounded-xl border border-slate-200">
                  <div
                    className="h-full w-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${cover})` }}
                  />
                </div>
              )}
            </div>
            <label className="flex h-11 cursor-pointer items-center rounded-full bg-indigo-500 px-4 text-sm font-semibold text-white transition hover:bg-indigo-600">
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              Upload
            </label>
          </div>

          <div className="flex justify-between gap-3 pt-3 text-sm">
            <button
              type="button"
              className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
            >
              <CopyCheck className="size-4" />
              Save template
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-full border border-slate-200 px-4 py-2 font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
              >
                <MessageCircle className="mr-2 inline size-4" />
                Request feedback
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                <Send className="size-4" />
                Create draft
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

function Pipeline({
  contentByStatus,
  onStatusChange,
  onDuplicate,
  onRemove,
}: {
  contentByStatus: Record<ContentStatus, ContentItem[]>;
  onStatusChange: (id: string, status: ContentStatus) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const columns: { key: ContentStatus; label: string; accent: string }[] = [
    { key: "draft", label: "In production", accent: "bg-slate-200 text-slate-600" },
    { key: "scheduled", label: "Scheduled", accent: "bg-indigo-200 text-indigo-600" },
    { key: "published", label: "Published", accent: "bg-emerald-200 text-emerald-600" },
  ];

  return (
    <section className="rounded-3xl border border-slate-200/60 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Content pipeline
          </h2>
          <p className="text-sm text-slate-500">
            Kanban overview of every post, reel, and story across workflows.
          </p>
        </div>
        <button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
          <Layers className="size-4" />
          Create board view
        </button>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {columns.map((column) => (
          <div
            key={column.key}
            className="flex h-full flex-col rounded-3xl border border-slate-100 bg-slate-50/60 p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                <div className={`rounded-full px-2.5 py-1 text-xs font-bold ${column.accent}`}>
                  {contentByStatus[column.key].length}
                </div>
                {column.label}
              </div>
              <button className="text-xs font-semibold text-slate-400 transition hover:text-slate-600">
                + Add card
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {contentByStatus[column.key].map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {item.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                        <ContentTypeBadge type={item.contentType} />
                        <span>
                          {format(parseISO(item.schedule), "MMM d, h:mma")}
                        </span>
                        <span>•</span>
                        <span>{item.hashtags.length} tags</span>
                      </div>
                    </div>
                    <button
                      onClick={() => onRemove(item.id)}
                      className="text-xs font-semibold text-slate-400 transition hover:text-red-500"
                    >
                      Remove
                    </button>
                  </div>

                  <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                    {item.caption}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <Users2 className="size-4" />
                      {item.collaborators.join(", ")}
                    </div>
                    {item.notes && <div className="line-clamp-1 max-w-[160px]">{item.notes}</div>}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-slate-500">
                    <div className="flex gap-2">
                      {column.key !== "draft" && (
                        <button
                          onClick={() => onStatusChange(item.id, "draft")}
                          className="rounded-full border border-slate-200 px-3 py-1 transition hover:border-slate-300 hover:text-slate-700"
                        >
                          Move to draft
                        </button>
                      )}
                      {column.key !== "scheduled" && (
                        <button
                          onClick={() => onStatusChange(item.id, "scheduled")}
                          className="rounded-full border border-slate-200 px-3 py-1 transition hover:border-indigo-300 hover:text-indigo-600"
                        >
                          Schedule
                        </button>
                      )}
                      {column.key !== "published" && (
                        <button
                          onClick={() => onStatusChange(item.id, "published")}
                          className="rounded-full border border-slate-200 px-3 py-1 transition hover:border-emerald-300 hover:text-emerald-600"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => onDuplicate(item.id)}
                      className="flex items-center gap-1 rounded-full px-2 py-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    >
                      <CopyCheck className="size-3.5" /> Duplicate
                    </button>
                  </div>
                </article>
              ))}
              {contentByStatus[column.key].length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-6 text-center text-sm text-slate-400">
                  Drop drafts here to get started.
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ContentTypeBadge({ type }: { type: ContentType }) {
  const map: Record<ContentType, { label: string; tone: string; icon: ComponentType<{ className?: string }> }> = {
    Post: { label: "Post", tone: "bg-slate-100 text-slate-600", icon: Flame },
    Reel: { label: "Reel", tone: "bg-rose-100 text-rose-600", icon: ActivitySquare },
    Story: { label: "Story", tone: "bg-amber-100 text-amber-600", icon: Clock3 },
    Carousel: { label: "Carousel", tone: "bg-indigo-100 text-indigo-600", icon: Layers },
  };

  const Icon = map[type].icon;

  return (
    <span className={twMerge("flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold", map[type].tone)}>
      <Icon className="size-3" /> {map[type].label}
    </span>
  );
}

function CalendarPanel({ upcoming }: { upcoming: ContentItem[] }) {
  return (
    <section className="rounded-3xl border border-slate-200/60 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Content calendar
          </h2>
          <p className="text-sm text-slate-500">
            Automatically optimized posting windows with reminders.
          </p>
        </div>
        <button className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
          View weekly timeline
        </button>
      </header>

      <div className="mt-6 flex flex-col gap-3">
        {upcoming.map((item) => {
          const scheduleDate = parseISO(item.schedule);
          const overdue = isBefore(scheduleDate, new Date());
          return (
            <article
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div
                  className="size-12 rounded-2xl"
                  style={{ background: item.cover ?? "linear-gradient(135deg,#c4c7ff,#a5b4fc)" }}
                />
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {item.title}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <ContentTypeBadge type={item.contentType} />
                    <span>
                      {format(scheduleDate, "MMM d, h:mma")} · {item.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                {overdue && item.status !== "published" ? (
                  <span className="rounded-full bg-red-100 px-3 py-1 text-red-500">
                    Needs attention
                  </span>
                ) : isToday(scheduleDate) ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-600">
                    Today&apos;s slot
                  </span>
                ) : (
                  <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-600">
                    Best time
                  </span>
                )}
                <button className="rounded-full border border-slate-200 px-3 py-1 text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
                  Optimize
                </button>
              </div>
            </article>
          );
        })}
        {upcoming.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 px-4 py-10 text-center text-sm text-slate-400">
            Schedule content to populate the smart calendar.
          </div>
        )}
      </div>
    </section>
  );
}

function InsightsPanel({ content }: { content: ContentItem[] }) {
  const published = content.filter((item) => item.status === "published");
  const average = (
    published.reduce((acc, item) => acc + item.insights.engagement, 0) /
    (published.length || 1)
  ).toFixed(1);

  const topPosts = [...published]
    .sort((a, b) => b.insights.reach - a.insights.reach)
    .slice(0, 3);

  return (
    <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Insights radar</h2>
        <button className="rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100">
          Export report
        </button>
      </header>

      <div className="mt-5 flex flex-col gap-4">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-400">
            Performance pulse
          </p>
          <p className="mt-1 text-3xl font-semibold text-indigo-600">{average}%</p>
          <p className="text-xs text-indigo-500">Avg engagement (last 10 posts)</p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs font-semibold text-slate-500">
            <MetricPill label="Reach" value="▲ 18.2%" tone="emerald" />
            <MetricPill label="Saves" value="▲ 12.0%" tone="purple" />
            <MetricPill label="Shares" value="▲ 9.7%" tone="amber" />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Top performing creations
          </p>
          {topPosts.map((item) => (
            <article
              key={item.id}
              className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3"
            >
              <div
                className="size-12 rounded-2xl"
                style={{ background: item.cover ?? "linear-gradient(135deg,#e0e7ff,#c7d2fe)" }}
              />
              <div className="flex-1 text-sm">
                <p className="font-semibold text-slate-700">{item.title}</p>
                <div className="flex gap-4 text-xs text-slate-400">
                  <span>{item.insights.reach.toLocaleString()} reach</span>
                  <span>{item.insights.saves} saves</span>
                  <span>{item.insights.comments} comments</span>
                </div>
              </div>
              <button className="rounded-full border border-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50">
                View breakdown
              </button>
            </article>
          ))}
          {topPosts.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-400">
              Publish content to unlock performance insights.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function MetricPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "emerald" | "purple" | "amber";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    purple: "bg-violet-50 text-violet-600 border-violet-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
  };
  return (
    <div
      className={`rounded-xl border px-4 py-2 ${tones[tone]}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide">{label}</p>
      <p className="text-sm font-bold">{value}</p>
    </div>
  );
}

function IdeasPanel({
  prompts,
  onUsePrompt,
}: {
  prompts: string[];
  onUsePrompt: (prompt: string) => void;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Ideation hub
          </h2>
          <p className="text-sm text-slate-500">
            Smart prompts for hooks, storylines, and carousel scripts.
          </p>
        </div>
        <button className="flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
          <Sparkles className="size-3.5" /> Generate
        </button>
      </header>

      <div className="mt-5 flex flex-col gap-3">
        {prompts.map((prompt) => (
          <article
            key={prompt}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-sm text-slate-600 shadow-sm"
          >
            <p>{prompt}</p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <Tag className="size-4" /> Suggested angle
              </div>
              <button
                onClick={() => onUsePrompt(prompt)}
                className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white transition hover:bg-slate-800"
              >
                Create draft
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function HashtagPlaylists({
  playlists,
  selected,
  onToggle,
}: {
  playlists: { title: string; tags: string[] }[];
  selected: string[];
  onToggle: (tag: string) => void;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Hashtag playlists
          </h2>
          <p className="text-sm text-slate-500">
            Curated sets matched to each goal.
          </p>
        </div>
        <button className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
          Refresh trends
        </button>
      </header>

      <div className="mt-5 flex flex-col gap-4">
        {playlists.map((playlist) => (
          <article
            key={playlist.title}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">
                {playlist.title}
              </p>
              <span className="text-xs font-semibold text-slate-400">
                {playlist.tags.length} tags
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {playlist.tags.map((tag) => {
                const active = selected.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => onToggle(tag)}
                    className={twMerge(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition",
                      active
                        ? "border-indigo-300 bg-indigo-50 text-indigo-600"
                        : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function AssetLibrary({ assets }: { assets: LibraryAsset[] }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Asset library
          </h2>
          <p className="text-sm text-slate-500">
            Drag & drop media, templates, audio, and overlays.
          </p>
        </div>
        <button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
          <Plus className="size-3.5" /> Upload
        </button>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {assets.map((asset) => (
          <article
            key={asset.id}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-sm shadow-sm"
          >
            <div
              className="mb-3 h-24 rounded-xl"
              style={{ background: asset.palette }}
            />
            <p className="font-semibold text-slate-800">{asset.label}</p>
            <p className="text-xs text-slate-400">Used {asset.usage} times</p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-500 shadow-sm">
                {asset.category}
              </span>
              {asset.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-500"
                >
                  {tag}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function AutomationPanel({
  automations,
  onToggle,
}: {
  automations: AutomationRecipe[];
  onToggle: (id: string) => void;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Automation cockpit
          </h2>
          <p className="text-sm text-slate-500">
            Rules that sync comments, reposts, and reminders.
          </p>
        </div>
        <button className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700">
          Manage recipes
        </button>
      </header>

      <div className="mt-5 flex flex-col gap-3">
        {automations.map((recipe) => (
          <article
            key={recipe.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm shadow-sm"
          >
            <div>
              <p className="font-semibold text-slate-700">{recipe.name}</p>
              <p className="text-xs text-slate-400">{recipe.description}</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-400">
              <span>{recipe.metric}</span>
              <button
                onClick={() => onToggle(recipe.id)}
                className={twMerge(
                  "flex items-center gap-1 rounded-full border px-3 py-1 transition",
                  recipe.active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700",
                )}
              >
                <CheckCircle2 className="size-3.5" />
                {recipe.active ? "Active" : "Enable"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
