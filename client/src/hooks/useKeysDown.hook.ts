import { useRef, type DependencyList } from "react";
import { useWindowHandler } from "./useWindowHandler.hook";

export type UseKeysDownCB = (keysDown: { readonly [KEY in string]: true }, e: KeyboardEvent) => unknown;

export const useKeysDown = (
	cb: UseKeysDownCB,
	dependencies: DependencyList
) => {
	const keysDownRef = useRef<{ [KEY in string]: true }>({});

	useWindowHandler(
		(e) => {
			keysDownRef.current[e.key] = true;
			cb({ ...keysDownRef.current }, e);
		},
		// eslint-disable-next-line react-hooks/exhaustive-deps
		dependencies,
		"keydown"
	);
	useWindowHandler((e) => delete keysDownRef.current[e.key], [], "keyup");
};
