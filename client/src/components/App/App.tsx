import { awaitTime } from "@repo/shared";
import clsx from "clsx";
import type { FC } from "react";
import { memo, useEffect, useState } from "react";
import { TransitionGroup } from "react-transition-group";
import { AppContext } from "#contexts/AppContext.ctx.tsx";
import { useEventDispatcher } from "@sandy-likes-code/event-dispatcher.react";
import { useCallbackStable } from "#hooks/useCallbackStable.hook.ts";
import { useInUse } from "#hooks/useInUse.hook.ts";
import type { SetView, ViewName, ViewParameters } from "#types/view.types.ts";
import { renderView } from "#utils/view.utils.ts";
import { getDispatcherForButton } from "@sandy-likes-code/event-dispatcher.gamepad";
import { CLICKABLE_FOCUS_SELECTORS } from "#utils/move-focus.utils.ts";
import { View } from "#components/View/View.tsx";
import { ModalsProvider } from "@mantine/modals";

import classes from "./App.module.scss";

export type AppProps = {
	readonly className?: string;
};

type ViewState<VIEW extends ViewName = ViewName> = {
	readonly view: VIEW;
	readonly args: ViewParameters<VIEW>;
};

const DEFAULT_VIEW: ViewState<"HOME"> = { view: "HOME", args: [] };
const faceBottom = getDispatcherForButton("FACE_BOTTOM");

export const App: FC<AppProps> = memo(({ className }) => {
	const { inUse: thinking, reserveWhile: thinkWhile } = useInUse();
	const [viewState, setViewState] = useState<ViewState>(DEFAULT_VIEW);
	const isMainView = viewState.view === DEFAULT_VIEW.view;

	const setView = useCallbackStable<SetView>((view, ...args) => setViewState({ view, args }));

	const goBack = useCallbackStable(() => setViewState(DEFAULT_VIEW));

	useEventDispatcher(faceBottom, ({ value: { pressed } }) => {
		const active = document.activeElement;
		if (
			pressed &&
			active instanceof HTMLElement &&
			CLICKABLE_FOCUS_SELECTORS.some((selector) => active.matches(selector)) &&
			!active.closest("[inert]")
		)
			active.click();
	});

	useEffect(() => {
		// animate briefly on mount
		thinkWhile(() => awaitTime(1000));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<ModalsProvider>
			<AppContext thinkWhile={thinkWhile} setView={setView}>
				<div
					className={clsx("App", className, classes.root, thinking && classes["root--thinking"])}
				>
					<TransitionGroup>
						<View key={viewState.view} onBack={isMainView ? undefined : goBack}>
							{(transitionStatus) =>
								renderView(viewState.view, { transitionStatus }, ...viewState.args)
							}
						</View>
					</TransitionGroup>
				</div>
			</AppContext>
		</ModalsProvider>
	);
});

App.displayName = "App";
