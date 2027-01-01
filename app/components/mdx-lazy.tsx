"use client";

import dynamic from "next/dynamic";

// These two bring a lot of code with them and only one case study uses each. Loading them from here means
// the other posts and case studies don't pay for them. It has to be a client file: dynamic() in a server
// file doesn't split the code.
export const MarmaladeLogo = dynamic(() => import("../playground/marmalade/MarmaladeLogo"));
export const AdaptiveDemo = dynamic(() => import("../playground/adaptive-demo").then((m) => m.AdaptiveDemo));
