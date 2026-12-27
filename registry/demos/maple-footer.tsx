"use client";

import { type ComponentType } from "react";
import { MapleFooter } from "../quarry/maple-footer";

/** The footers with a scene, using the copy of the pictures this site serves. */
const footer = (C: ComponentType<Record<string, unknown>>) =>
  function FooterDemo(props: Record<string, unknown>) {
    return <C {...props} from="/footers/" />;
  };

const Demo = footer(MapleFooter as ComponentType<Record<string, unknown>>);
export default Demo;
