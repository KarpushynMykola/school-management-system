import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSchool,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaUsers,
  FaExclamationTriangle,
  FaCheckCircle,
  FaUserSlash,
  FaChartLine,
  FaArrowUp,
  FaArrowDown,
  FaLightbulb,
} from "react-icons/fa";
import styles from "./AdminMainPage.module.scss";
import api from "../../../api/axios";
import {
  pluralStudents,
  pluralTeachers,
  pluralClasses,
  pluralYears,
} from "../../../utils/labels";

// ---COMPONENTS---
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
import { ProfileSection } from "../../../components/widgets/profileSection/ProfileSection";

const LEVEL_COLORS = {
  primary: "#29b68b",
  basic: "#2978b9",
  senior: "#7c5cbf",
  other: "#94a3b8",
};

const STUDENT_STATUS_SEGMENTS = [
  { key: "active", label: "Активні", color: "#29b68b" },
  { key: "graduated", label: "Випускники", color: "#2978b9" },
  { key: "left", label: "Вибули", color: "#d9534f" },
];

const ATTENTION_CONFIG = [
  {
    id: "classes_without_teacher",
    key: "classesWithoutTeacher",
    title: "Класи без класного керівника",
    description: "Призначте керівників, щоб кожен клас мав відповідального",
    to: "/admin_panel/classes_list",
  },
  {
    id: "students_without_class",
    key: "studentsWithoutClass",
    title: "Учні без класу",
    description: "Зарахуйте активних учнів до відповідних класів",
    to: "/admin_panel/students_list",
  },
  {
    id: "empty_classes",
    key: "emptyClasses",
    title: "Порожні активні класи",
    description: "У цих класах зараз немає жодного активного учня",
    to: "/admin_panel/classes_list",
  },
  {
    id: "teachers_incomplete_profile",
    key: "teachersIncompleteProfile",
    title: "Вчителі з незаповненим профілем",
    description: "Не вказані предмети викладання або номер телефону",
    to: "/admin_panel/teachers_list",
  },
];

const TREND_LABELS = {
  growing: "Зростання контингенту",
  declining: "Спад контингенту",
  stable: "Стабільна динаміка",
};

const CONFIDENCE_LABELS = {
  high: "Висока достовірність",
  medium: "Помірна достовірність",
  low: "Низька достовірність",
};

const formatDecimal = (value) =>
  typeof value === "number" ? value.toFixed(1).replace(".", ",") : "—";

const formatPercent = (part, total) => {
  if (!total) return "0%";
  return `${Math.round((part / total) * 100)}%`;
};

export const AdminMainPage = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");
        const { data } = await api.get("/admin/stats", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStats(data);
      } catch (err) {
        setStatsError(
          err.response?.data?.message || "Не вдалося завантажити статистику",
        );
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const totals = stats?.totals;
  const distribution = stats?.distribution ?? [];
  const levels = stats?.levels ?? [];
  const subjects = stats?.subjects ?? [];
  const studentStatuses = stats?.studentStatuses;
  const yearlyDynamics = stats?.yearlyDynamics ?? [];
  const forecast = stats?.forecast;
  const anomalies = stats?.anomalies;
  const maxForecastStudents = Math.max(
    forecast?.baselineStudents ?? 0,
    ...(forecast?.points?.map((p) => p.predictedStudents) ?? []),
    1,
  );

  const maxClassCount = Math.max(...distribution.map((c) => c.count), 1);
  const totalLevelStudents = levels.reduce((sum, l) => sum + l.students, 0);
  const maxYearStudents = Math.max(
    ...yearlyDynamics.map((y) => y.studentsCount),
    1,
  );
  const hasMultipleActiveYears = (totals?.currentYears?.length ?? 0) > 1;
  const singleTeacherSubjectsCount = subjects.filter(
    (s) => s.count === 1,
  ).length;

  const statCards = [
    {
      id: "classes",
      label: "Активні класи",
      value: totals ? totals.activeClasses : "—",
      sub: totals
        ? [
            totals.currentYears?.length ? totals.currentYears.join(", ") : null,
            `в архіві: ${totals.archivedClasses}`,
          ]
            .filter(Boolean)
            .join(" · ")
        : "",
      icon: FaSchool,
      color: "#2978b9",
    },
    {
      id: "students",
      label: "Активні учні",
      value: totals ? totals.activeStudents : "—",
      sub: totals
        ? `випускників: ${totals.graduatedStudents} · вибуло: ${totals.leftStudents}`
        : "",
      icon: FaUserGraduate,
      color: "#29b68b",
    },
    {
      id: "teachers",
      label: "Активні вчителі",
      value: totals ? totals.activeTeachers : "—",
      sub: totals
        ? `керують: ${totals.teachersWithClass} · вільні: ${totals.freeTeachers}`
        : "",
      icon: FaChalkboardTeacher,
      color: "#7c5cbf",
    },
    {
      id: "avg_size",
      label: "Середня наповненість",
      value: totals ? formatDecimal(totals.avgClassSize) : "—",
      sub:
        totals && totals.minClassSize !== null
          ? `уч./клас · мін. ${totals.minClassSize}, макс. ${totals.maxClassSize}`
          : totals
            ? "Активних класів немає"
            : "",
      icon: FaUsers,
      color: "#e08e2b",
    },
  ];

  const attentionItems = ATTENTION_CONFIG.map((item) => ({
    ...item,
    count: stats?.attention?.[item.key] ?? 0,
  })).filter((item) => item.count > 0);

  const formatSignedDecimal = (value) => {
    if (typeof value !== "number") return "—";
    const prefix = value > 0 ? "+" : "";
    return `${prefix}${value.toFixed(1).replace(".", ",")}`;
  };

  const formatSignedInt = (value) => {
    if (typeof value !== "number") return "—";
    return value > 0 ? `+${value}` : String(value);
  };

  return (
    <div className={styles.container}>
      <HeaderBlock title="Головна" />

      <ProfileSection />

      <div className={styles.block}>
        <div className={styles.block__head}>
          <h2>Статистика</h2>
        </div>

        {statsLoading && <div className={styles.status}>Завантаження…</div>}
        {statsError && <div className={styles.error}>{statsError}</div>}

        <div className={styles.stats}>
          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                className={styles.stat}
                key={stat.id}
                style={{ "--accent": stat.color }}
              >
                <div className={styles.stat__icon}>
                  <Icon size={24} />
                </div>
                <div className={styles.stat__body}>
                  <div className={styles.stat__value}>{stat.value}</div>
                  <div className={styles.stat__label}>{stat.label}</div>
                  {stat.sub && (
                    <div className={styles.stat__sub}>{stat.sub}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {levels.length > 0 && (
          <>
            <h3 className={styles.subtitle}>Розподіл за ланками школи</h3>

            {totalLevelStudents > 0 && (
              <div
                className={styles.segmented}
                role="img"
                aria-label="Співвідношення учнів за ланками школи"
              >
                {levels.map((lvl) =>
                  lvl.students > 0 ? (
                    <div
                      key={lvl.key}
                      className={styles.segmented__part}
                      style={{
                        width: `${(lvl.students / totalLevelStudents) * 100}%`,
                        backgroundColor: LEVEL_COLORS[lvl.key] ?? "#94a3b8",
                      }}
                      title={`${lvl.label} (${lvl.range}): ${lvl.students} ${pluralStudents(lvl.students)}`}
                    />
                  ) : null,
                )}
              </div>
            )}

            <div className={styles.levels}>
              {levels.map((lvl) => (
                <div className={styles.level} key={lvl.key}>
                  <div className={styles.level__top}>
                    <span
                      className={styles.level__dot}
                      style={{
                        backgroundColor: LEVEL_COLORS[lvl.key] ?? "#94a3b8",
                      }}
                    />
                    <span className={styles.level__name}>{lvl.label}</span>
                    <span className={styles.level__range}>{lvl.range}</span>
                  </div>
                  <div className={styles.level__value}>
                    {lvl.students} {pluralStudents(lvl.students)}
                    <span className={styles.level__percent}>
                      {formatPercent(lvl.students, totalLevelStudents)}
                    </span>
                  </div>
                  <div className={styles.level__meta}>
                    {lvl.classes} {pluralClasses(lvl.classes)}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className={styles.sectionHead}>
          <h3 className={styles.subtitle}>Розподіл учнів по класах</h3>
          {distribution.some((row) => !row.hasTeacher) && (
            <span className={styles.legendHint}>
              <FaUserSlash size={13} /> — без класного керівника
            </span>
          )}
        </div>

        <div className={styles.bars}>
          {distribution.length === 0 && !statsLoading && !statsError && (
            <div className={styles.status}>Активних класів ще немає</div>
          )}
          {distribution.map((row) => (
            <div className={styles.bar} key={row.classId}>
              <span className={styles.bar__name}>
                {row.name}
                {hasMultipleActiveYears && (
                  <small className={styles.bar__year}>{row.academicYear}</small>
                )}
                {!row.hasTeacher && (
                  <span
                    className={styles.bar__warn}
                    title="Класний керівник не призначений"
                    aria-label="Без класного керівника"
                  >
                    <FaUserSlash size={13} />
                  </span>
                )}
              </span>
              <div className={styles.bar__track}>
                <div
                  className={`${styles.bar__fill} ${
                    row.count === 0 ? styles.bar__fill_empty : ""
                  }`}
                  style={{ width: `${(row.count / maxClassCount) * 100}%` }}
                />
              </div>
              <span className={styles.bar__count}>{row.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.block}>
        <div className={styles.block__head}>
          <h2>Потребує уваги</h2>
        </div>

        {attentionItems.length > 0 ? (
          <div className={styles.attention}>
            {attentionItems.map((item) => (
              <div className={styles.attention__item} key={item.id}>
                <div className={styles.attention__icon}>
                  <FaExclamationTriangle size={20} />
                </div>
                <div className={styles.attention__text}>
                  <div className={styles.attention__title}>{item.title}</div>
                  <div className={styles.attention__description}>
                    {item.description}
                  </div>
                </div>
                <div className={styles.attention__count}>{item.count}</div>
                <Button_2
                  text="Переглянути"
                  onClick={() => navigate(item.to)}
                />
              </div>
            ))}
          </div>
        ) : stats ? (
          <div className={styles.empty}>
            <FaCheckCircle size={22} />
            <span>Усе гаразд, нічого не потребує уваги</span>
          </div>
        ) : null}
      </div>

      {stats && (
        <div className={styles.block}>
          <div className={styles.block__head}>
            <h2>Покриття предметів</h2>
            {singleTeacherSubjectsCount > 0 && (
              <span className={styles.legendHint}>
                Бурштиновим виділено предмети з 1 викладачем (
                {singleTeacherSubjectsCount})
              </span>
            )}
          </div>

          {subjects.length === 0 ? (
            <div className={styles.status}>
              В активних вчителів ще не вказано жодного предмета
            </div>
          ) : (
            <div className={styles.subjects}>
              {subjects.map((subject) => {
                const isSingle = subject.count === 1;

                return (
                  <div
                    key={subject.name}
                    className={`${styles.subject} ${
                      isSingle ? styles.subject_risk : ""
                    }`}
                    title={
                      isSingle
                        ? "Лише один викладач — можливий ризик при заміні"
                        : `${subject.count} ${pluralTeachers(subject.count)}`
                    }
                  >
                    <span className={styles.subject__name}>{subject.name}</span>
                    <span className={styles.subject__count}>
                      {subject.count} {pluralTeachers(subject.count)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {stats && (
        <div className={styles.block}>
          <div className={styles.block__head}>
            <h2>Контингент та динаміка</h2>
          </div>

          <h3 className={styles.subtitle}>
            Структура бази учнів (усього: {studentStatuses?.total ?? 0})
          </h3>

          {studentStatuses?.total > 0 ? (
            <>
              <div
                className={styles.segmented}
                role="img"
                aria-label="Розподіл учнів за статусами"
              >
                {STUDENT_STATUS_SEGMENTS.map((seg) => {
                  const count = studentStatuses[seg.key] ?? 0;
                  if (count === 0) return null;

                  return (
                    <div
                      key={seg.key}
                      className={styles.segmented__part}
                      style={{
                        width: `${(count / studentStatuses.total) * 100}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.label}: ${count}`}
                    />
                  );
                })}
              </div>

              <div className={styles.statusLegend}>
                {STUDENT_STATUS_SEGMENTS.map((seg) => {
                  const count = studentStatuses[seg.key] ?? 0;

                  return (
                    <div className={styles.statusLegend__item} key={seg.key}>
                      <span
                        className={styles.statusLegend__dot}
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className={styles.statusLegend__label}>
                        {seg.label}
                      </span>
                      <span className={styles.statusLegend__value}>
                        {count} ({formatPercent(count, studentStatuses.total)})
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className={styles.status}>Учнів у системі ще немає</div>
          )}

          <h3 className={styles.subtitle}>Динаміка по навчальних роках</h3>

          {yearlyDynamics.length === 0 ? (
            <div className={styles.status}>
              Даних по навчальних роках ще немає
            </div>
          ) : (
            <>
              <div className={styles.dynamics}>
                {yearlyDynamics.map((row, index) => {
                  const prev = index > 0 ? yearlyDynamics[index - 1] : null;
                  const delta = prev
                    ? row.studentsCount - prev.studentsCount
                    : null;

                  return (
                    <div
                      className={styles.dynamics__row}
                      key={row.academicYear}
                    >
                      <div className={styles.dynamics__year}>
                        <span>{row.academicYear}</span>
                        <span
                          className={`${styles.dynamics__badge} ${
                            row.isActive ? styles.dynamics__badge_active : ""
                          }`}
                        >
                          {row.isActive ? "Поточний" : "Архів"}
                        </span>
                      </div>

                      <div className={styles.dynamics__track}>
                        <div
                          className={`${styles.dynamics__fill} ${
                            row.isActive ? "" : styles.dynamics__fill_archive
                          }`}
                          style={{
                            width: `${(row.studentsCount / maxYearStudents) * 100}%`,
                          }}
                        />
                      </div>

                      <div className={styles.dynamics__meta}>
                        <strong>
                          {row.studentsCount}{" "}
                          {pluralStudents(row.studentsCount)}
                        </strong>
                        <span>
                          {row.classesCount} {pluralClasses(row.classesCount)} ·
                          сер. {formatDecimal(row.avgClassSize)}
                        </span>
                        {delta !== null && delta !== 0 && (
                          <span
                            className={`${styles.dynamics__delta} ${
                              delta > 0
                                ? styles.dynamics__delta_up
                                : styles.dynamics__delta_down
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {yearlyDynamics.length === 1 && (
                <p className={styles.hint}>
                  Історичне порівняння з’явиться після завершення навчального
                  року та переходу класів в архів.
                </p>
              )}
            </>
          )}
        </div>
      )}
      {stats && (
        <div className={styles.block}>
          <div className={styles.block__head}>
            <h2>Прогноз та виявлення аномалій</h2>
            <span className={styles.legendHint}>
              <FaChartLine size={14} /> Лінійна регресія
            </span>
          </div>

          <h3 className={styles.subtitle}>
            Прогноз кількості учнів на {forecast?.horizon ?? 5} років
          </h3>

          {!forecast?.available ? (
            <div className={styles.status}>
              {forecast?.reason || "Недостатньо даних для прогнозування"}
            </div>
          ) : (
            <>
              <div className={styles.forecastSummary}>
                <div className={styles.forecastCard}>
                  <div className={styles.forecastCard__label}>
                    Очікувано у {forecast.finalYear}
                  </div>
                  <div className={styles.forecastCard__value}>
                    {forecast.finalPredictedStudents}{" "}
                    {pluralStudents(forecast.finalPredictedStudents)}
                  </div>
                  <div className={styles.forecastCard__sub}>
                    {formatSignedInt(forecast.totalChange)} (
                    {formatSignedDecimal(forecast.totalChangePercent)}%) від{" "}
                    {forecast.baselineYear}
                  </div>
                </div>

                <div className={styles.forecastCard}>
                  <div className={styles.forecastCard__label}>
                    Середній темп змін
                  </div>
                  <div className={styles.forecastCard__value}>
                    {formatSignedDecimal(forecast.slopePerYear)} уч./рік
                  </div>
                  <div className={styles.forecastCard__sub}>
                    {TREND_LABELS[forecast.trend] ?? forecast.trend}
                  </div>
                </div>

                <div className={styles.forecastCard}>
                  <div className={styles.forecastCard__label}>
                    Достовірність моделі
                  </div>
                  <div className={styles.forecastCard__value}>
                    {forecast.rSquaredPercent}%
                  </div>
                  <div className={styles.forecastCard__sub}>
                    {CONFIDENCE_LABELS[forecast.confidence]} · база:{" "}
                    {forecast.basedOnYears} {pluralYears(forecast.basedOnYears)}
                  </div>
                </div>
              </div>

              <div className={styles.dynamics}>
                {forecast.points.map((point) => (
                  <div
                    className={styles.dynamics__row}
                    key={point.academicYear}
                  >
                    <div className={styles.dynamics__year}>
                      <span>{point.academicYear}</span>
                      <span
                        className={`${styles.dynamics__badge} ${styles.dynamics__badge_forecast}`}
                      >
                        Прогноз
                      </span>
                    </div>

                    <div
                      className={`${styles.dynamics__track} ${styles.dynamics__track_forecast}`}
                    >
                      <div
                        className={`${styles.dynamics__fill} ${styles.dynamics__fill_forecast}`}
                        style={{
                          width: `${(point.predictedStudents / maxForecastStudents) * 100}%`,
                        }}
                      />
                    </div>

                    <div className={styles.dynamics__meta}>
                      <strong>
                        {point.predictedStudents}{" "}
                        {pluralStudents(point.predictedStudents)}
                      </strong>
                      {point.deltaFromPrev !== 0 && (
                        <span
                          className={`${styles.dynamics__delta} ${
                            point.deltaFromPrev > 0
                              ? styles.dynamics__delta_up
                              : styles.dynamics__delta_down
                          }`}
                        >
                          {formatSignedInt(point.deltaFromPrev)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {forecast.points.some((p) => p.reachedZeroFloor) && (
                <p className={styles.hint}>
                  За збереження поточного темпу спаду модель досягає нульової
                  позначки — значення обмежено знизу нулем.
                </p>
              )}
            </>
          )}

          <div className={styles.sectionHead}>
            <h3 className={styles.subtitle}>
              Виявлення аномалій наповненості класів
            </h3>
            {anomalies?.stats && (
              <span className={styles.legendHint}>
                Середнє: {formatDecimal(anomalies.stats.mean)} уч. · σ ={" "}
                {formatDecimal(anomalies.stats.stdDev)} · норма:{" "}
                {anomalies.stats.thresholds.underfillNorm}–
                {anomalies.stats.thresholds.overloadNorm} уч.
              </span>
            )}
          </div>

          {!anomalies?.available ? (
            <div className={styles.status}>
              {anomalies?.reason || "Недостатньо даних для виявлення аномалій"}
            </div>
          ) : anomalies.totalCount === 0 ? (
            <div className={styles.empty}>
              <FaCheckCircle size={22} />
              <span>Наповненість усіх активних класів у межах норми</span>
            </div>
          ) : (
            <>
              <div className={styles.anomaliesGrid}>
                <div className={styles.anomalyColumn}>
                  <div className={styles.anomalyColumn__head}>
                    <span
                      className={`${styles.anomalyColumn__icon} ${styles.anomalyColumn__icon_over}`}
                    >
                      <FaArrowUp size={13} />
                    </span>
                    <h4>Перевантажені класи ({anomalies.overloaded.length})</h4>
                  </div>

                  {anomalies.overloaded.length === 0 ? (
                    <div className={styles.anomalyEmpty}>
                      Перевантажених класів не виявлено
                    </div>
                  ) : (
                    <div className={styles.anomalyList}>
                      {anomalies.overloaded.map((item) => (
                        <div
                          key={item.classId}
                          className={`${styles.anomalyCard} ${styles.anomalyCard_over}`}
                        >
                          <div className={styles.anomalyCard__top}>
                            <span className={styles.anomalyCard__name}>
                              {item.name}
                            </span>
                            <span
                              className={`${styles.severity} ${
                                item.severity === "high"
                                  ? styles.severity_high
                                  : styles.severity_medium
                              }`}
                            >
                              {item.severity === "high"
                                ? "Критично"
                                : "Помірно"}
                            </span>
                            <span className={styles.anomalyCard__count}>
                              {item.count} {pluralStudents(item.count)}
                            </span>
                          </div>

                          <div className={styles.anomalyCard__metrics}>
                            {formatSignedDecimal(item.deviationFromMean)} від
                            середнього
                          </div>

                          <div className={styles.anomalyCard__rec}>
                            <FaLightbulb size={13} />
                            <span>{item.recommendation}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={styles.anomalyColumn}>
                  <div className={styles.anomalyColumn__head}>
                    <span
                      className={`${styles.anomalyColumn__icon} ${styles.anomalyColumn__icon_under}`}
                    >
                      <FaArrowDown size={13} />
                    </span>
                    <h4>
                      Малокомплектні класи ({anomalies.underfilled.length})
                    </h4>
                  </div>

                  {anomalies.underfilled.length === 0 ? (
                    <div className={styles.anomalyEmpty}>
                      Малокомплектних класів не виявлено
                    </div>
                  ) : (
                    <div className={styles.anomalyList}>
                      {anomalies.underfilled.map((item) => (
                        <div
                          key={item.classId}
                          className={`${styles.anomalyCard} ${styles.anomalyCard_under}`}
                        >
                          <div className={styles.anomalyCard__top}>
                            <span className={styles.anomalyCard__name}>
                              {item.name}
                            </span>
                            <span
                              className={`${styles.severity} ${
                                item.severity === "high"
                                  ? styles.severity_high
                                  : styles.severity_medium
                              }`}
                            >
                              {item.severity === "high"
                                ? "Критично"
                                : "Помірно"}
                            </span>
                            <span className={styles.anomalyCard__count}>
                              {item.count} {pluralStudents(item.count)}
                            </span>
                          </div>

                          <div className={styles.anomalyCard__metrics}>
                            {formatSignedDecimal(item.deviationFromMean)} від
                            середнього
                          </div>

                          <div className={styles.anomalyCard__rec}>
                            <FaLightbulb size={13} />
                            <span>{item.recommendation}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.anomaliesFooter}>
                <Button_2
                  text="Керувати класами"
                  onClick={() => navigate("/admin_panel/classes_list")}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
