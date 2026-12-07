import { ActionIcon } from "@mantine/core";
import { useModals } from "@mantine/modals";
import { IconArrowBigRight } from "@tabler/icons-react";
import clsx from "clsx";
import type { FC, ReactNode } from "react";
import { memo, useRef, useState } from "react";
import { CSSTransition, type TransitionStatus } from "react-transition-group";
import { useEventDispatcher } from "@sandy-likes-code/event-dispatcher.react";
import { useCallbackStable } from "#hooks/useCallbackStable.hook.ts";
import { useKeysDown, type UseKeysDownCB } from "#hooks/useKeysDown.hook.ts";
import { useWindowHandler } from "#hooks/useWindowHandler.hook.ts";
import type { Vec2 } from "#types/vec2.types.ts";
import {
	allGamepadDirection,
	getDispatcherForButton,
} from "@sandy-likes-code/event-dispatcher.gamepad";
import { moveFocus } from "#utils/move-focus.utils.ts";
import { resolveNestedTransitionStatuses } from "#utils/transition.utils.ts";
import type { InjectableTransitionProps } from "#components/ui/TransitionInjector/TransitionInjector.tsx";
import { ViewProvider } from "./View.ctx";
import classes from "./View.module.scss";

export type ViewProps = InjectableTransitionProps & {
	readonly className?: string;
	readonly children: (transitionStatus: TransitionStatus) => ReactNode;
	readonly onBack?: () => void;
};

const move = (vec: Vec2, e?: KeyboardEvent) => moveFocus(vec, document.body, e);
const faceRight = getDispatcherForButton("FACE_RIGHT");
const onKeysDown: UseKeysDownCB = ({ ArrowUp, ArrowDown, ArrowLeft, ArrowRight }, e) =>
	move(
		{
			x: (ArrowRight ? 1 : 0) + (ArrowLeft ? -1 : 0),
			y: (ArrowDown ? 1 : 0) + (ArrowUp ? -1 : 0),
		},
		e
	);

export const View: FC<ViewProps> = memo(
	({ className, children, onBack, in: isPresent = true, onExited, ...rest }) => {
		const nodeRef = useRef<HTMLDivElement>(null);
		const [isReady, setIsReady] = useState(false);
		const [currentThinkingId, setCurrentThinkingId] = useState<string>();
		const markViewAsReady = useCallbackStable(() => setIsReady(true));
		useWindowHandler(() => setCurrentThinkingId(undefined), [], "focus");

		const { modals } = useModals();
		const modalsOpen = !!modals.length;

		useEventDispatcher(allGamepadDirection, move);
		useKeysDown(onKeysDown, []);
		useEventDispatcher(faceRight, ({ pressed }) => {
			if (
				pressed &&
				onBack &&
				!modalsOpen &&
				nodeRef.current &&
				!nodeRef.current.hasAttribute("inert")
			)
				onBack();
		});

		return (
			<CSSTransition
				nodeRef={nodeRef}
				timeout={500}
				classNames={{
					enter: classes["root--transition-enter"],
					enterActive: classes["root--transition-enter-active"],
					enterDone: classes["root--transition-enter-done"],
					exit: classes["root--transition-exit"],
					exitActive: classes["root--transition-exit-active"],
					exitDone: classes["root--transition-exit-done"],
				}}
				{...rest}
				in={isPresent}
				onExited={onExited}
			>
				{(transitionStatus) => (
					<CSSTransition
						nodeRef={nodeRef}
						timeout={500}
						in={isPresent && isReady}
						classNames={{
							enter: classes["root--opacity-enter"],
							enterActive: classes["root--opacity-enter-active"],
							enterDone: classes["root--opacity-enter-done"],
							exit: classes["root--opacity-exit"],
							exitActive: classes["root--opacity-exit-active"],
							exitDone: classes["root--opacity-exit-done"],
						}}
					>
						{(opacityStatus) => {
							const status = resolveNestedTransitionStatuses(transitionStatus, opacityStatus);
							return (
								<ViewProvider
									markViewAsReady={markViewAsReady}
									currentThinkingId={currentThinkingId}
									setCurrentThinkingId={setCurrentThinkingId}
								>
									<div
										ref={nodeRef}
										className={clsx("View", className, classes.root)}
										inert={status !== "entered" || !isPresent || modalsOpen}
									>
										{children(status)}
										{onBack && (
											<ActionIcon className={classes.back} aria-label="Back" onClick={onBack}>
												<IconArrowBigRight />
											</ActionIcon>
										)}
									</div>
								</ViewProvider>
							);
						}}
					</CSSTransition>
				)}
			</CSSTransition>
		);
	}
);

View.displayName = "View";
