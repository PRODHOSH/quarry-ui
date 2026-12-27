"use client";

import { type ComponentType } from "react";
import { WhaleFooter } from "../quarry/whale-footer";

/** The footers with a scene, using the copy of the pictures this site serves. */
const footer = (C: ComponentType<Record<string, unknown>>) =>
  function FooterDemo(props: Record<string, unknown>) {
    return <C {...props} from="/footers/" />;
  };

const Demo = footer(WhaleFooter as ComponentType<Record<string, unknown>>);
export default Demo;
