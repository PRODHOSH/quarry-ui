"use client";

import { ContourShader } from "../quarry/contour-shader";
import { type ComponentType } from "react";

function ContourShaderDemo(props: Record<string, unknown>) {
  return (
    <ContourShader line="#c9f26b" glow="#1fa5a0" ground="#06120d" {...props} className="h-[34rem]">
      <div className="text-center">
        <p className="font-label text-xs uppercase tracking-[0.3em] text-primary">Move your cursor</p>
        <h3 className="mt-3 max-w-[14ch] text-balance px-6 text-4xl font-medium tracking-tight sm:text-6xl">Where industry meets restoration.</h3>
      </div>
    </ContourShader>
  );
}

const Demo = ContourShaderDemo as ComponentType;
export default Demo;
