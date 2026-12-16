import { ButtonRoot } from "#components/ui/ButtonRoot/ButtonRoot.tsx";
import { CustomLoader } from "#components/ui/CustomLoader/CustomLoader.tsx";
import type { Vec2 } from "#src/types/vec2.types.ts";
import { moveFocus } from "#src/utils/move-focus.utils.ts";
import {
  Accordion,
  Button,
  createTheme,
  Loader,
  type MantineColorsTuple
} from "@mantine/core";
import clsx from "clsx";
import buttonClasses from "./Button.module.scss";

const button = Button.extend({
	classNames: (_theme, props) => ({
		root: clsx(buttonClasses.root, props.disabled && buttonClasses.disabled),
	}),
	defaultProps: {
		component: ButtonRoot,
		variant: "filled",
		size: "md",
		color: "dark",
	},
	vars: (_theme, props) => ({
		root:
			props.variant === "subtle"
				? {}
				: {
						"--button-height": "48px",
						"--button-padding-x": "calc(var(--mantine-spacing-sm) * 2)",
						"--button-fz": "1rem",
						"--button-radius": "var(--mantine-radius-default)",
						"--button-color": "var(--mantine-color-white)",
						"--button-bd": "1px outset var(--button-bg)",
					},
	}),
});

const accordionControl = Accordion.Control.extend({
	defaultProps: {
		onKeyDownCapture: (e) => {
			if (
				e.key === "ArrowUp" ||
				e.key === "ArrowLeft" ||
				e.key === "ArrowRight" ||
				e.key === "ArrowDown"
			) {
				e.stopPropagation();
				e.preventDefault();

				let v: Vec2 = { x: 0, y: 0 };

				switch (e.key) {
					case "ArrowUp":
						v = { ...v, y: -1 };
						break;
					case "ArrowLeft":
						v = { ...v, x: -1 };
						break;
					case "ArrowRight":
						v = { ...v, x: 1 };
						break;
					case "ArrowDown":
						v = { ...v, y: 1 };
						break;
				}

				if (!!v.x || !!v.y) moveFocus(v, document.body, e);
			}
		},
	},
});

const loader = Loader.extend({
	defaultProps: {
		color: "pop",
		size: "1em",
		type: "launcher",
		loaders: {
			...Loader.defaultLoaders,
			launcher: CustomLoader,
		},
	},
});

const surface: MantineColorsTuple = [
	"#777799",
	"#6e6e92",
	"#67678a",
	"#616181",
	"#5a5a78",
	"#545470",
	"#4d4d67",
	"#47475e",
	"#404055",
	"#333344",
];

const dark: MantineColorsTuple = [
	"#777799",
	"#6e6e92",
	"#67678a",
	"#616181",
	"#5a5a78",
	"#545470",
	"#4d4d67",
	"#47475e",
	"#333344",
	"#181820",
];

const pop: MantineColorsTuple = [
	"#ffdb99",
	"#ffd07a",
	"#ffc55c",
	"#ffbb3d",
	"#ffb01f",
	"#ffa500",
	"#e09100",
	"#c27d00",
	"#a36a00",
	"#664200",
];

const control: MantineColorsTuple = [
	"#7a7a9e",
	"#65658a",
	"#5b5b7c",
	"#4e4e6b",
	"#36364a",
	"#1e1e29",
	"#191922",
	"#13131b",
	"#101016",
	"#0e0e12",
];

const error: MantineColorsTuple = [
	"#fff5f5",
	"#ffe3e3",
	"#ffc9c9",
	"#ffa8a8",
	"#ff8787",
	"#ff6b6b",
	"#fa5252",
	"#f03e3e",
	"#e03131",
	"#c92a2a",
];

export const mantineTheme = createTheme({
	fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
	primaryColor: "pop",
	primaryShade: { light: 5, dark: 5 },
	colors: {
		dark,
		surface,
		pop,
		control,
		error,
	},
	defaultRadius: "16px",
	spacing: {
		xs: "4px",
		sm: "8px",
		md: "12px",
		lg: "16px",
		xl: "24px",
	},
	components: {
		Button: button,
		Loader: loader,
		AccordionControl: accordionControl,
	},
});
