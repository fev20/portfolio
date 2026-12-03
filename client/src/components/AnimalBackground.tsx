import { useEffect, useRef, useState, type CSSProperties } from "react";

const animals = {
  cat: { sheet: "a", x: 550, y: 0, width: 500, height: 510 },
  capybara: { sheet: "a", x: 695, y: 535, width: 640, height: 489 },
  squirrel: { sheet: "b", x: 525, y: 15, width: 500, height: 495 },
  hamster: { sheet: "b", x: 60, y: 40, width: 440, height: 480 },
  dog: { sheet: "a", x: 10, y: 15, width: 540, height: 490 },
  mouse: { sheet: "a", x: 1070, y: 50, width: 400, height: 480 },
  otter: { sheet: "b", x: 55, y: 530, width: 445, height: 494 },
} as const;

interface AnimalBackgroundProps {
  animal: keyof typeof animals;
  placement:
    | "hero"
    | "about"
    | "skills"
    | "projects"
    | "experience"
    | "education"
    | "contact";
}

export default function AnimalBackground({
  animal,
  placement,
}: AnimalBackgroundProps) {
  const sprite = animals[animal];
  const marker = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target = marker.current?.closest("section") ?? marker.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const style = {
    "--animal-aspect": `${sprite.width} / ${sprite.height}`,
    "--animal-sheet": visible
      ? `url("${import.meta.env.BASE_URL}images/stickers/animal-sheet-${sprite.sheet}.png")`
      : "none",
    visibility: visible ? "visible" : "hidden",
    "--animal-sheet-width": 1536 / sprite.width,
    "--animal-sheet-height": 1024 / sprite.width,
    "--animal-offset-x": -sprite.x / sprite.width,
    "--animal-offset-y": -sprite.y / sprite.width,
  } as CSSProperties;

  return (
    <div
      ref={marker}
      className={`animal-background animal-background--${placement}`}
      style={style}
      aria-hidden="true"
      data-animal-background={animal}
    />
  );
}
