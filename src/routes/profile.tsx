import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserRound, LogOut, BookOpen, Settings, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMekong, usePrivateData } from "@/components/mekong/context";
import { PlaceCard, EmptyMoments } from "@/components/mekong/places";
import { MomentCard } from "@/components/mekong/moment-card";
import { supabase } from "@/integrations/supabase/client";
import { saveProfile } from "@/lib/mekong/data.functions";
import { passportSummary, profileSchema } from "@/lib/mekong/validation";
import { discoveryQuery } from "@/lib/mekong/queries";
import { pageHead } from "@/lib/mekong/content";
export const Route = createFileRoute("/profile")({
  head: () =>
    pageHead(
      "Your Mekong Passport",
      "Manage your profile, favorite places, community contributions and digital travel passport.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryQuery),
  component: Profile,
});
function Profile() {
  const { t, user, ready, language, setLanguage } = useMekong();
  const privateData = usePrivateData();
  const { data: discovery } = useSuspenseQuery(discoveryQuery);
  const [tab, setTab] = useState("posts");
  const [edit, setEdit] = useState(false);
  const client = useQueryClient();
  const save = useServerFn(saveProfile);
  const mutation = useMutation({
    mutationFn: (form: FormData) =>
      save({
        data: profileSchema.parse({
          username: form.get("username"),
          country: form.get("country"),
          bio: form.get("bio"),
          language,
        }),
      }),
    onSuccess: () => {
      setEdit(false);
      client.invalidateQueries({ queryKey: ["private"] });
      toast.success(language === "en" ? "Profile saved" : "Đã lưu hồ sơ");
    },
    onError: (e) => toast.error(e.message),
  });
  if (!ready) return <div className="page-width py-16">{t.loading}</div>;
  if (!user)
    return (
      <div className="page-width">
        <div className="auth-layout">
          <BookOpen size={40} className="mx-auto text-primary mb-5" />
          <h1>{t.profileTitle}</h1>
          <p>{t.passportCopy}</p>
          <Button asChild className="w-full">
            <Link to="/auth">{t.signIn}</Link>
          </Button>
        </div>
      </div>
    );
  if (privateData.isError)
    return (
      <div className="page-width py-16">
        <p>{privateData.error.message}</p>
        <Button onClick={() => privateData.refetch()}>
          {language === "en" ? "Try again" : "Thử lại"}
        </Button>
      </div>
    );
  if (!privateData.data) return <div className="page-width py-16">{t.loading}</div>;
  const { profile, posts, favorites, isAdmin } = privateData.data;
  const summary = passportSummary(posts);
  const favoritePlaces = discovery.places.filter((p) => favorites.some((f) => f.place_id === p.id));
  return (
    <div className="page-width fade-in">
      <header className="profile-heading">
        <div className="profile-identity">
          <span className="avatar">{profile.username.slice(0, 1)}</span>
          <div className="min-w-0">
            <h1>{profile.username}</h1>
            <p>
              {profile.country} · {profile.bio || t.tagline}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setEdit(!edit)}
            aria-label={t.edit}
            title={t.edit}
          >
            <Settings />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t.signout}
            title={t.signout}
            onClick={async () => {
              const { error } = await supabase.auth.signOut();
              if (error) toast.error(error.message);
            }}
          >
            <LogOut />
          </Button>
        </div>
      </header>
      {edit && (
        <form
          className="form-panel mb-6"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(new FormData(e.currentTarget));
          }}
        >
          <div className="field-row">
            <div className="field">
              <label htmlFor="profile-name">{t.username}</label>
              <Input
                id="profile-name"
                name="username"
                defaultValue={profile.username}
                maxLength={60}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="country">{t.country}</label>
              <Input
                id="country"
                name="country"
                defaultValue={profile.country}
                maxLength={100}
                required
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="bio">{t.bio}</label>
            <Textarea id="bio" name="bio" defaultValue={profile.bio} maxLength={500} />
          </div>
          <div className="flex justify-between gap-4">
            <select
              className="field-select"
              aria-label={t.language}
              value={language}
              onChange={(e) => setLanguage(e.target.value === "vi" ? "vi" : "en")}
            >
              <option value="en">English</option>
              <option value="vi">Tiếng Việt</option>
            </select>
            <Button disabled={mutation.isPending}>{t.saveProfile}</Button>
          </div>
        </form>
      )}
      <section className="passport-summary">
        <div>
          <div className="flex items-center gap-3">
            <BookOpen className="text-primary" />
            <h2>{t.passport}</h2>
          </div>
          <p className="muted-note mt-2">{t.nonMonetary}</p>
        </div>
        <div className="passport-stat">
          <strong>{summary.points}</strong>
          <span>{t.points}</span>
        </div>
        <div className="passport-stat">
          <strong>{summary.stamps}</strong>
          <span>{t.stamps}</span>
        </div>
      </section>
      <section className="profile-content">
        <div className="profile-tabs">
          <Button variant={tab === "posts" ? "secondary" : "ghost"} onClick={() => setTab("posts")}>
            {t.posts}
          </Button>
          <Button
            variant={tab === "favorites" ? "secondary" : "ghost"}
            onClick={() => setTab("favorites")}
          >
            {t.favorites}
          </Button>
          {isAdmin && (
            <Button asChild variant="outline">
              <Link to="/admin">
                <ShieldCheck />
                {t.admin}
              </Link>
            </Button>
          )}
        </div>
        {tab === "posts" ? (
          posts.length ? (
            posts.map((p) => <MomentCard key={p.id} moment={p} />)
          ) : (
            <EmptyMoments />
          )
        ) : favoritePlaces.length ? (
          <div className="place-grid">
            {favoritePlaces.map((p) => (
              <PlaceCard key={p.id} place={p} />
            ))}
          </div>
        ) : (
          <p className="muted-note py-8">
            {language === "en"
              ? "Your saved discoveries will appear here."
              : "Địa điểm đã lưu sẽ xuất hiện tại đây."}
          </p>
        )}
      </section>
    </div>
  );
}
