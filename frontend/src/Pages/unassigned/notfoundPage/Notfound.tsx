import { useTranslation } from "react-i18next";
import { NavLink, useNavigate } from "react-router-dom";

export function MyNotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-bg-main flex flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-2xl bg-surface-container/80 backdrop-blur-md border border-outline p-8 space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center">
          <span className="material-symbols-outlined text-3xl">explore_off</span>
        </div>

        <div className="space-y-2">
          <p className="font-code-sm text-code-sm uppercase tracking-widest text-primary font-semibold">
            404
          </p>
          <h1 className="font-headline-md text-2xl font-bold text-text-main">
            {t("unassigned.pageNotFound", "404 - Page Not Found")}
          </h1>
          <p className="font-body-md text-body-md text-text-muted">
            {t(
              "unassigned.pageNotFoundDesc",
              "The page you are looking for does not exist or has been moved.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <NavLink
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary/90 font-label-md text-label-md font-semibold transition-colors"
          >
            <span className="material-symbols-outlined text-lg">home</span>
            {t("unassigned.backToDashboard", "Back to Dashboard")}
          </NavLink>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-outline bg-surface-container-high text-text-main hover:bg-surface-container-highest font-label-md text-label-md font-medium transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            {t("unassigned.goBack", "Go Back")}
          </button>
        </div>
      </div>
    </main>
  );
}
