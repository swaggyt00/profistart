import Link from "next/link";
import {
  chatGPTSignInPath,
  chatGPTSignOutPath,
  getChatGPTUser,
} from "../chatgpt-auth";
import { Dashboard } from "./dashboard";
import { GraduationCap, MonitorPlay, LockKeyhole } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function Account() {
  const user = await getChatGPTUser();
  return (
    <div className="portal">
      <header>
        <div className="wrap">
          <Link href="/" className="brand">
            <span className="brandMark" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            ProfiStart
          </Link>
          <div className="user">
            <Link className="navlink" href="/">
              <MonitorPlay size={18} />
              Демо
            </Link>
            {user && (
              <a
                className="navlink"
                href={chatGPTSignOutPath("/")}
                target="_top"
              >
                Выйти
              </a>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {user ? (
          <Dashboard />
        ) : (
          <>
            <div className="titleLine">
              <h1>Личный кабинет</h1>
            </div>
            <div className="columns editor entrance">
              <section className="card flow">
                <div className="tile t0">
                  <GraduationCap />
                </div>
                <h2>Войти в ProfiStart</h2>
                <p>
                  Продолжайте практику с любого устройства. При первом входе
                  выберите направление обучения и создайте профиль.
                </p>
                <a
                  href={chatGPTSignInPath("/account")}
                  target="_top"
                  className="primary"
                >
                  Войти через ChatGPT
                </a>
                <div className="muted">
                  Управление аккаунтом и восстановление пароля выполняются через
                  ChatGPT. Для регистрации в ProfiStart отдельный пароль не
                  нужен.
                </div>
              </section>
              <div className="intro">
                <div className="promoArt" />
                <h2>Учитесь на практике</h2>
                <p>
                  Откройте кейс по маркетингу, деловой переписке или финансам. В
                  личном кабинете ваши ответы хранятся отдельно от примеров.
                </p>
              </div>
            </div>
            <div className="guestNote">
              <LockKeyhole size={18} />У преподавателей есть отдельное
              подтверждение доступа. Для знакомства с платформой можно{" "}
              <Link href="/">попробовать демо</Link>.
            </div>
          </>
        )}
      </main>
    </div>
  );
}
