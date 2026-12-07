"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getName, getRole, getToken } from "@/lib/api";
import type { SceneResp } from "@/lib/types";
import SceneCreator from "./SceneCreator";
import SceneList from "./SceneList";
import SettingsPanel from "./SettingsPanel";
import NotificationsPanel from "./NotificationsPanel";
import SceneReviewQueue from "./SceneReviewQueue";
import TopicSuggestionQueue from "./TopicSuggestionQueue";
import SubscriptionPlansPanel from "./SubscriptionPlansPanel";
import UserList from "./UserList";
import LandingSectionsPanel from "./LandingSectionsPanel";
import FeedbackQueue from "./FeedbackQueue";
import AssessmentPanel from "./AssessmentPanel";
import VerbsPanel from "./VerbsPanel";
import AnalyticsPanel from "./AnalyticsPanel";
import SpeakingTopicsPanel from "./SpeakingTopicsPanel";
import VideoClipsPanel from "./VideoClipsPanel";
import WritingPromptsPanel from "./WritingPromptsPanel";
import CoursePanel from "./CoursePanel";
import PodcastsPanel from "./PodcastsPanel";
import FourThousandWordsPanel from "./FourThousandWordsPanel";
import SongsPanel from "./SongsPanel";
import ResourcesPanel from "./ResourcesPanel";
import IdiomsPanel from "./IdiomsPanel";
import RoleplaysPanel from "./RoleplaysPanel";
import LearningPathsPanel from "./LearningPathsPanel";
import InterviewEspPanel from "./InterviewEspPanel";
import TelegramChannelPanel from "./TelegramChannelPanel";
import InstagramPanel from "./InstagramPanel";
import HabitActivitiesPanel from "./HabitActivitiesPanel";
import type { SceneSubmission, TopicSuggestion } from "@/lib/types";

type Tab =
  | "create"
  | "list"
  | "settings"
  | "notifications"
  | "telegramChannel"
  | "instagramPost"
  | "review"
  | "topics"
  | "subscriptions"
  | "users"
  | "landing"
  | "feedback"
  | "assessment"
  | "verbs"
  | "analytics"
  | "speakingTopics"
  | "videoClips"
  | "writing"
  | "course"
  | "podcasts"
  | "fourThousandWords"
  | "songs"
  | "roleplays"
  | "idioms"
  | "paths"
  | "resources"
  | "interviewEsp"
  | "habitActivities";

export default function DashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("create");
  const [name, setName] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  // صحنه‌ای که در حال ویرایش است (اگر null باشد، فرم در حالت ساخت جدید است)
  const [editScene, setEditScene] = useState<SceneResp | null>(null);
  // پیشنهادی که در حال بررسی است (فرم را از روی آن پر می‌کند)
  const [reviewSubmission, setReviewSubmission] = useState<SceneSubmission | null>(null);
  const [submissionReloadKey, setSubmissionReloadKey] = useState(0);
  // پیشنهاد موضوعی که در حال بررسی است
  const [reviewTopicSuggestion, setReviewTopicSuggestion] = useState<TopicSuggestion | null>(
    null
  );
  const [topicReloadKey, setTopicReloadKey] = useState(0);

  // توست ساده
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  function notify(msg: string, type: "ok" | "err" = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  }

  // نگهبان احراز هویت
  useEffect(() => {
    const token = getToken();
    const role = getRole();
    if (!token || role !== "admin") {
      router.replace("/login");
      return;
    }
    setName(getName() || "ادمین");
    setReady(true);
  }, [router]);

  function logout() {
    clearSession();
    router.replace("/login");
  }

  if (!ready) {
    return <div className="center-screen">در حال بررسی دسترسی...</div>;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1 className="sidebar-title">پنل ادمین شادوئینگ</h1>
        <nav className="sidebar-nav">
          <button
            className={`sidebar-link ${tab === "create" ? "active" : ""}`}
            onClick={() => setTab("create")}
          >
            {reviewSubmission
              ? "بررسی پیشنهاد"
              : reviewTopicSuggestion
              ? "بررسی موضوع"
              : editScene
              ? "ویرایش صحنه"
              : "ساخت صحنه"}
          </button>
          <button
            className={`sidebar-link ${tab === "list" ? "active" : ""}`}
            onClick={() => setTab("list")}
          >
            لیست صحنه‌ها
          </button>
          <button
            className={`sidebar-link ${tab === "settings" ? "active" : ""}`}
            onClick={() => setTab("settings")}
          >
            تنظیمات
          </button>
          <button
            className={`sidebar-link ${tab === "notifications" ? "active" : ""}`}
            onClick={() => setTab("notifications")}
          >
            نوتیفیکیشن‌ها
          </button>
          <button
            className={`sidebar-link ${tab === "telegramChannel" ? "active" : ""}`}
            onClick={() => setTab("telegramChannel")}
          >
            📢 کانال تلگرام
          </button>
          <button
            className={`sidebar-link ${tab === "instagramPost" ? "active" : ""}`}
            onClick={() => setTab("instagramPost")}
          >
            📸 پست اینستاگرام
          </button>
          <button
            className={`sidebar-link ${tab === "review" ? "active" : ""}`}
            onClick={() => setTab("review")}
          >
            پیشنهادهای کاربران
          </button>
          <button
            className={`sidebar-link ${tab === "topics" ? "active" : ""}`}
            onClick={() => setTab("topics")}
          >
            پیشنهادهای موضوع
          </button>
          <button
            className={`sidebar-link ${tab === "subscriptions" ? "active" : ""}`}
            onClick={() => setTab("subscriptions")}
          >
            اشتراک‌ها
          </button>
          <button
            className={`sidebar-link ${tab === "users" ? "active" : ""}`}
            onClick={() => setTab("users")}
          >
            کاربران
          </button>
          <button
            className={`sidebar-link ${tab === "landing" ? "active" : ""}`}
            onClick={() => setTab("landing")}
          >
            صفحه معرفی
          </button>
          <button
            className={`sidebar-link ${tab === "feedback" ? "active" : ""}`}
            onClick={() => setTab("feedback")}
          >
            پیشنهادات و انتقادات
          </button>
          <button
            className={`sidebar-link ${tab === "assessment" ? "active" : ""}`}
            onClick={() => setTab("assessment")}
          >
            تست تعیین سطح
          </button>
          <button
            className={`sidebar-link ${tab === "verbs" ? "active" : ""}`}
            onClick={() => setTab("verbs")}
          >
            افعال چندمعنایی
          </button>
          <button
            className={`sidebar-link ${tab === "course" ? "active" : ""}`}
            onClick={() => setTab("course")}
          >
            🌱 قدم اول
          </button>
          <button
            className={`sidebar-link ${tab === "paths" ? "active" : ""}`}
            onClick={() => setTab("paths")}
          >
            🧭 مسیرهای آموزشی
          </button>
          <button
            className={`sidebar-link ${tab === "podcasts" ? "active" : ""}`}
            onClick={() => setTab("podcasts")}
          >
            🎧 پادکست
          </button>
          <button
            className={`sidebar-link ${tab === "fourThousandWords" ? "active" : ""}`}
            onClick={() => setTab("fourThousandWords")}
          >
            📚 ۴۰۰۰ واژه ضروری
          </button>
          <button
            className={`sidebar-link ${tab === "songs" ? "active" : ""}`}
            onClick={() => setTab("songs")}
          >
            🎵 آهنگ
          </button>
          <button
            className={`sidebar-link ${tab === "roleplays" ? "active" : ""}`}
            onClick={() => setTab("roleplays")}
          >
            🎭 نقش‌آفرینی
          </button>
          <button
            className={`sidebar-link ${tab === "videoClips" ? "active" : ""}`}
            onClick={() => setTab("videoClips")}
          >
            🎬 تمرین با ویدیو
          </button>
          <button
            className={`sidebar-link ${tab === "habitActivities" ? "active" : ""}`}
            onClick={() => setTab("habitActivities")}
          >
            🎥 موقعیت‌های واقعی (۲۰ث)
          </button>
          <button
            className={`sidebar-link ${tab === "writing" ? "active" : ""}`}
            onClick={() => setTab("writing")}
          >
            ✍️ تمرین نوشتن
          </button>
          <button
            className={`sidebar-link ${tab === "speakingTopics" ? "active" : ""}`}
            onClick={() => setTab("speakingTopics")}
          >
            🎤 صحبت درباره‌ی موضوع
          </button>
          <button
            className={`sidebar-link ${tab === "interviewEsp" ? "active" : ""}`}
            onClick={() => setTab("interviewEsp")}
          >
            🎯 مصاحبه و زبان تخصصی
          </button>
          <button
            className={`sidebar-link ${tab === "idioms" ? "active" : ""}`}
            onClick={() => setTab("idioms")}
          >
            💬 اصطلاحات
          </button>
          <button
            className={`sidebar-link ${tab === "resources" ? "active" : ""}`}
            onClick={() => setTab("resources")}
          >
            📚 کتابخانه‌ی محتوا
          </button>
          <button
            className={`sidebar-link ${tab === "analytics" ? "active" : ""}`}
            onClick={() => setTab("analytics")}
          >
            📊 آمار اپ
          </button>
        </nav>
        <div className="sidebar-foot">
          <span className="userbox">{name}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>
            خروج
          </button>
        </div>
      </aside>

      <main className="container">
        {tab === "create" && (
          <SceneCreator
            notify={notify}
            onSaved={() => setReloadKey((k) => k + 1)}
            editScene={editScene}
            onCancelEdit={() => setEditScene(null)}
            fromSubmission={reviewSubmission}
            onApproved={() => {
              setReviewSubmission(null);
              setReloadKey((k) => k + 1);
              setSubmissionReloadKey((k) => k + 1);
              setTab("review");
            }}
            onCancelReview={() => setReviewSubmission(null)}
            fromTopicSuggestion={reviewTopicSuggestion}
            onTopicApproved={() => {
              setReviewTopicSuggestion(null);
              setReloadKey((k) => k + 1);
              setTopicReloadKey((k) => k + 1);
              setTab("topics");
            }}
            onCancelTopicReview={() => setReviewTopicSuggestion(null)}
          />
        )}
        {tab === "list" && (
          <SceneList
            notify={notify}
            reloadKey={reloadKey}
            onEdit={(scene) => {
              setEditScene(scene);
              setTab("create");
            }}
          />
        )}
        {tab === "settings" && <SettingsPanel notify={notify} />}
        {tab === "notifications" && <NotificationsPanel notify={notify} />}
        {tab === "telegramChannel" && <TelegramChannelPanel notify={notify} />}
        {tab === "instagramPost" && <InstagramPanel notify={notify} />}
        {tab === "review" && (
          <SceneReviewQueue
            notify={notify}
            reloadKey={submissionReloadKey}
            onReview={(submission) => {
              setReviewSubmission(submission);
              setEditScene(null);
              setTab("create");
            }}
          />
        )}
        {tab === "topics" && (
          <TopicSuggestionQueue
            notify={notify}
            reloadKey={topicReloadKey}
            onReview={(suggestion) => {
              setReviewTopicSuggestion(suggestion);
              setReviewSubmission(null);
              setEditScene(null);
              setTab("create");
            }}
          />
        )}
        {tab === "subscriptions" && <SubscriptionPlansPanel notify={notify} />}
        {tab === "users" && <UserList notify={notify} />}
        {tab === "verbs" && <VerbsPanel notify={notify} />}
        {tab === "landing" && <LandingSectionsPanel notify={notify} />}
        {tab === "feedback" && <FeedbackQueue notify={notify} />}
        {tab === "assessment" && <AssessmentPanel notify={notify} />}
        {tab === "analytics" && <AnalyticsPanel notify={notify} />}
        {tab === "speakingTopics" && <SpeakingTopicsPanel notify={notify} />}
        {tab === "videoClips" && <VideoClipsPanel notify={notify} />}
        {tab === "writing" && <WritingPromptsPanel notify={notify} />}
        {tab === "course" && <CoursePanel notify={notify} />}
        {tab === "podcasts" && <PodcastsPanel notify={notify} />}
        {tab === "fourThousandWords" && <FourThousandWordsPanel notify={notify} />}
        {tab === "songs" && <SongsPanel notify={notify} />}
        {tab === "roleplays" && <RoleplaysPanel notify={notify} />}
        {tab === "idioms" && <IdiomsPanel notify={notify} />}
        {tab === "paths" && <LearningPathsPanel notify={notify} />}
        {tab === "resources" && <ResourcesPanel notify={notify} />}
        {tab === "interviewEsp" && <InterviewEspPanel notify={notify} />}
        {tab === "habitActivities" && <HabitActivitiesPanel notify={notify} />}
      </main>

      {toast && <div className={`toast show ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
