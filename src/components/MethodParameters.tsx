import type { MethodSettings } from "./JourneyAccess";
import { stages } from "../utils/journey";
export function MethodParameters({
  settings,
  save,
}: {
  settings: MethodSettings;
  save: (s: MethodSettings) => Promise<void>;
}) {
  return (
    <details>
      <summary>Parâmetros e recursos desta jornada</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const intervals = String(f.get("intervals")).split(",").map(Number);
          void save({
            durations: [0, 1, 2, 3, 4].map(
              (i) => 60 * Number(f.get("duration" + i)),
            ),
            threshold: Number(f.get("threshold")) / 100,
            expectedCycles: Number(f.get("cycles")),
            reviewIntervals: [...new Set(intervals)].sort((a, b) => a - b),
            calendarDaysRequired: !!f.get("all"),
            portraits: stages.map((_, i) =>
              String(f.get("portrait" + i) || ""),
            ),
          });
        }}
      >
        {[
          "Aquisição",
          "Compreensão",
          "Diagnóstico",
          "Recuperação",
          "Validação",
        ].map((s, i) => (
          <label key={s}>
            {s} · minutos
            <input
              type="number"
              min="1"
              max="240"
              name={"duration" + i}
              required
              defaultValue={
                (settings.durations ?? [1200, 600, 600, 600, 1200])[i] / 60
              }
            />
          </label>
        ))}
        <label>
          Aproveitamento mínimo (%)
          <input
            name="threshold"
            type="number"
            min="1"
            max="100"
            defaultValue={(settings.threshold ?? 0.8) * 100}
            required
          />
        </label>
        <label>
          Ciclos esperados na complexidade inicial
          <input
            name="cycles"
            type="number"
            min="1"
            max="100"
            step=".1"
            defaultValue={settings.expectedCycles ?? 1}
            required
          />
        </label>
        <label>
          Intervalos de revisão em dias
          <input
            name="intervals"
            required
            pattern="[1-9][0-9]*(,[1-9][0-9]*)*"
            defaultValue={(settings.reviewIntervals ?? [7, 30]).join(",")}
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="all"
            defaultChecked={settings.calendarDaysRequired}
          />{" "}
          Exigir frequência em todos os dias corridos
        </label>
        <details>
          <summary>Artes oficiais do personagem</summary>
          {stages.map((s, i) => (
            <label key={s}>
              {i + 1} · {s}
              <input
                type="url"
                name={"portrait" + i}
                pattern="https://.+"
                defaultValue={settings.portraits?.[i]}
                placeholder="Endereço HTTPS da arte aprovada"
              />
            </label>
          ))}
        </details>
        <button>Salvar nova versão</button>
      </form>
    </details>
  );
}
