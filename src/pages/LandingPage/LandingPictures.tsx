/*
 * Small drawings of the real screens for the front page: the content plan week, a post waiting
 * in the client's cabinet, the Telegram bot, the monthly report and payments. The clients and
 * figures are made-up examples (the page says so); they stay in Ukrainian in both languages,
 * like the app itself for the first launch.
 */

const GREEN = "#1f7a4d";
const AMBER = "#e0a400";
const BLUE = "#3b7bd4";
const GREY = "#9aa59e";

const WEEK: {
  day: string;
  posts: { client: string; title: string; status: string; color: string; drag?: boolean }[];
}[] = [
  {
    day: "Пн 11",
    posts: [{ client: "Зерно", title: "Карусель: зимове меню", status: "Погоджено", color: GREEN }],
  },
  {
    day: "Вт 12",
    posts: [
      { client: "Lumi", title: "Reels: манікюр за 60 сек", status: "Чекає клієнта", color: AMBER },
      { client: "Борода", title: "Stories: акція", status: "Чернетка", color: GREY },
    ],
  },
  {
    day: "Ср 13",
    posts: [{ client: "Зерно", title: "Пост: новий бариста", status: "На перевірці", color: BLUE }],
  },
  {
    day: "Чт 14",
    posts: [
      {
        client: "Lumi",
        title: "Карусель: догляд взимку",
        status: "Чекає клієнта",
        color: AMBER,
        drag: true,
      },
    ],
  },
  {
    day: "Пт 15",
    posts: [{ client: "Борода", title: "Reels: до і після", status: "Погоджено", color: GREEN }],
  },
];

export function WeekPicture({ label }: { label: string }) {
  return (
    <div className="vl-app" role="img" aria-label={label}>
      <div className="vl-app-bar">
        <i />
        <i />
        <i />
        <b>Контент-план</b>
        <span>Січень 2027</span>
      </div>
      <div className="vl-chips" aria-hidden="true">
        {["Усі", "Чернетка", "На перевірці", "Чекає клієнта", "Погоджено"].map((chip, i) => (
          <span key={chip} className={i === 0 ? "vl-chip vl-chip-on" : "vl-chip"}>
            {chip}
          </span>
        ))}
      </div>
      <div className="vl-week" aria-hidden="true">
        {WEEK.map((day) => (
          <div key={day.day} className="vl-day">
            <h4>{day.day}</h4>
            {day.posts.map((post) => (
              <div
                key={post.title}
                className={post.drag ? "vl-post vl-drag" : "vl-post"}
                style={{ borderLeftColor: post.color }}
              >
                <b>{post.title}</b>
                <em>
                  {post.client} · {post.status}
                </em>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CabinetPicture() {
  return (
    <div className="vl-card vl-phone">
      <span className="vl-tag">Чекає погодження</span>
      <div className="vl-photo" />
      <b>Нове зимове меню: какао з маршмелоу</b>
      <p className="vl-small">Карусель · Instagram · пт, 15 січня</p>
      <div className="vl-buttons">
        <b className="vl-ok">Погодити</b>
        <b className="vl-no">Потрібні правки</b>
      </div>
    </div>
  );
}

export function PlanPicture() {
  const rows = [
    ["Пн 11", "Зерно · Карусель", "Погоджено", GREEN],
    ["Вт 12", "Lumi · Reels", "Чекає клієнта", AMBER],
    ["Ср 13", "Зерно · Пост", "На перевірці", BLUE],
    ["Чт 14", "Борода · Stories", "Чернетка", GREY],
  ];
  return (
    <div className="vl-card">
      <div className="vl-rows">
        {rows.map(([day, title, status, color]) => (
          <div key={title} style={{ borderLeft: `4px solid ${color}` }}>
            <span>
              {title}
              <br />
              <em>{day}</em>
            </span>
            <b style={{ color, fontSize: 13 }}>{status}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TelegramPicture() {
  return (
    <div className="vl-tg">
      <div className="vl-msg">
        О 9:00, план на сьогодні: 3 пости до публікації, зйомка для «Зерна» о 14:00, оплата від
        студії Lumi.
        <small>09:00</small>
      </div>
      <div className="vl-msg">
        Через годину зум з кав'ярнею «Зерно»: обговорення лютого.
        <span className="vl-join">Приєднатися</span>
        <small>13:00</small>
      </div>
    </div>
  );
}

export function ReportPicture() {
  const bars: [string, number, number][] = [
    ["Каруселі", 80, 10],
    ["Reels", 56, 7],
    ["Stories", 40, 5],
    ["Пости", 16, 2],
  ];
  return (
    <div className="vl-card">
      <div className="vl-tiles">
        <div>
          <strong>24</strong>
          <span>постів вийшло</span>
        </div>
        <div>
          <strong>19</strong>
          <span>погоджено одразу</span>
        </div>
        <div>
          <strong>2,6</strong>
          <span>оцінка з 3</span>
        </div>
      </div>
      <div className="vl-bars">
        {bars.map(([name, width, count]) => (
          <div key={name}>
            {name}
            <i style={{ width: `${width}%` }} />
            {count}
          </div>
        ))}
      </div>
      <div className="vl-pdf">
        <b>PDF</b>Звіт для кав'ярні «Зерно», грудень 2026
      </div>
    </div>
  );
}

export function MoneyPicture() {
  return (
    <div className="vl-card">
      <div className="vl-rows">
        <div>
          <span>
            Студія манікюру Lumi
            <br />
            <em>до 10 січня</em>
          </span>
          <b>8 000 грн</b>
        </div>
        <div className="vl-late">
          <span>
            Барбершоп «Борода»
            <br />
            <em>прострочено на 3 дні</em>
          </span>
          <b>12 500 грн</b>
        </div>
        <div>
          <span>
            Кав'ярня «Зерно»
            <br />
            <em>оплачено 2 січня</em>
          </span>
          <b>9 000 грн</b>
        </div>
      </div>
    </div>
  );
}
