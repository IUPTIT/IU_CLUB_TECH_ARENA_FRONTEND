'use client';

import React, { useEffect, useRef } from 'react';
import * as Blockly from 'blockly/core';
import { pythonGenerator } from 'blockly/python';
import {
  ensureRiptBlocklyRegistered,
  getRiptZelosTheme,
  getSolutionWorkspaceState,
  getStarterWorkspaceState,
  getToolboxForMode,
  type BlocklyModeKey,
} from './blocklyConfig';

interface BlocklyWorkspaceProps {
  mode: BlocklyModeKey;
  draftKey: string;
  savedJson?: string;
  maxBlocks?: number;
  loadSolutionTrigger: number;
  resetStarterTrigger: number;
  resizeTrigger?: number;
  onCodeChange: (pythonCode: string, blockCount: number) => void;
  onSaveDraft: (draftKey: string, jsonText: string) => void;
  heightClass?: string;
}

const LEGACY_MACRO_TYPES = new Set([
  'ript_ifttt_temp_rule',
  'ript_ifttt_garden_rule',
  'ript_udu_card_rule',
  'ript_udu_bus_rule',
  'ript_maze_if_elif_else',
  'ript_maze_if_else',
  'ript_maze_repeat_until_goal',
  'ript_maze_turn_move',
  'ript_bird_if_else',
  'ript_bird_if_coord',
  'ript_turtle_repeat',
]);

function containsLegacyBlocks(jsonText: string): boolean {
  for (const legacy of LEGACY_MACRO_TYPES) {
    if (jsonText.includes(`"${legacy}"`)) return true;
  }
  return false;
}

export const BlocklyWorkspace: React.FC<BlocklyWorkspaceProps> = ({
  mode,
  draftKey,
  savedJson,
  maxBlocks,
  loadSolutionTrigger,
  resetStarterTrigger,
  resizeTrigger = 0,
  onCodeChange,
  onSaveDraft,
  heightClass = 'min-h-[600px] lg:h-[calc(100vh-210px)]',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const onCodeChangeRef = useRef(onCodeChange);
  const onSaveDraftRef = useRef(onSaveDraft);
  useEffect(() => {
    onCodeChangeRef.current = onCodeChange;
    onSaveDraftRef.current = onSaveDraft;
  });

  useEffect(() => {
    ensureRiptBlocklyRegistered();
    const container = containerRef.current;
    if (!container) return;

    const ws = Blockly.inject(container, {
      renderer: 'zelos',
      theme: getRiptZelosTheme(),
      toolbox: getToolboxForMode(mode) as unknown as Blockly.utils.toolbox.ToolboxDefinition,
      maxBlocks: maxBlocks ?? Infinity,
      grid: {
        spacing: 24,
        length: 2,
        colour: '#CBD5E1',
        snap: true,
      },
      zoom: {
        controls: true,
        wheel: false,
        startScale: 0.85,
        maxScale: 1.4,
        minScale: 0.5,
      },
      trashcan: true,
      move: {
        scrollbars: true,
        drag: true,
        wheel: true,
      },
    });

    // Ensure Scratch-style auto-close flyout after dragging any block
    const flyout = ws.getFlyout();
    if (flyout) {
      flyout.autoClose = true;
    }

    workspaceRef.current = ws;

    // Load saved JSON state (skip legacy macro drafts) or clean starter hat block
    let initialLoaded = false;
    if (savedJson && !containsLegacyBlocks(savedJson)) {
      try {
        const parsed = JSON.parse(savedJson);
        Blockly.serialization.workspaces.load(parsed, ws);
        initialLoaded = true;
      } catch {
        initialLoaded = false;
      }
    }
    if (!initialLoaded) {
      Blockly.serialization.workspaces.load(getStarterWorkspaceState(mode), ws);
    }

    const emitCode = () => {
      try {
        const code = pythonGenerator.workspaceToCode(ws);
        const count = ws.getAllBlocks(false).length;
        onCodeChangeRef.current(code, count);
      } catch {
        // ignore transient drag generation errors
      }
    };

    emitCode();

    const listener = (event: Blockly.Events.Abstract) => {
      if (event.isUiEvent) return;
      emitCode();
    };
    ws.addChangeListener(listener);

    // ResizeObserver for smooth fullscreen toggle, drawer open/close & responsive reflow
    const ro = new ResizeObserver(() => {
      if (workspaceRef.current) {
        Blockly.svgResize(workspaceRef.current);
      }
    });
    ro.observe(container);

    // Auto-save Blockly JSON state every 30s into localStorage via ArenaContext
    const autoSaveTimer = window.setInterval(() => {
      if (!workspaceRef.current) return;
      try {
        const serialized = Blockly.serialization.workspaces.save(workspaceRef.current);
        onSaveDraftRef.current(draftKey, JSON.stringify(serialized));
      } catch {
        // ignore
      }
    }, 30000);

    return () => {
      window.clearInterval(autoSaveTimer);
      ro.disconnect();
      try {
        const serialized = Blockly.serialization.workspaces.save(ws);
        onSaveDraftRef.current(draftKey, JSON.stringify(serialized));
      } catch {
        // ignore
      }
      ws.removeChangeListener(listener);
      ws.dispose();
      workspaceRef.current = null;
    };
  }, [mode, draftKey, maxBlocks]);

  // Explicit svgResize when fullscreen or slide-over drawer toggles
  useEffect(() => {
    if (!workspaceRef.current) return;
    const raf = window.requestAnimationFrame(() => {
      if (workspaceRef.current) {
        Blockly.svgResize(workspaceRef.current);
      }
    });
    const timer = window.setTimeout(() => {
      if (workspaceRef.current) {
        Blockly.svgResize(workspaceRef.current);
      }
    }, 180);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [resizeTrigger]);

  // Trigger loading genuine multi-block sample solution
  useEffect(() => {
    if (loadSolutionTrigger === 0 || !workspaceRef.current) return;
    const ws = workspaceRef.current;
    ws.clear();
    Blockly.serialization.workspaces.load(getSolutionWorkspaceState(mode), ws);
    Blockly.svgResize(ws);
    const code = pythonGenerator.workspaceToCode(ws);
    onCodeChangeRef.current(code, ws.getAllBlocks(false).length);
    const serialized = Blockly.serialization.workspaces.save(ws);
    onSaveDraftRef.current(draftKey, JSON.stringify(serialized));
  }, [loadSolutionTrigger, mode, draftKey]);

  // Trigger resetting to clean empty starter (only start hat block)
  useEffect(() => {
    if (resetStarterTrigger === 0 || !workspaceRef.current) return;
    const ws = workspaceRef.current;
    ws.clear();
    Blockly.serialization.workspaces.load(getStarterWorkspaceState(mode), ws);
    Blockly.svgResize(ws);
    const code = pythonGenerator.workspaceToCode(ws);
    onCodeChangeRef.current(code, ws.getAllBlocks(false).length);
    const serialized = Blockly.serialization.workspaces.save(ws);
    onSaveDraftRef.current(draftKey, JSON.stringify(serialized));
  }, [resetStarterTrigger, mode, draftKey]);

  return (
    <div
      ref={containerRef}
      data-testid={`blockly-workspace-${mode}`}
      className={`relative isolate z-0 w-full ${heightClass} rounded-[8px] border border-slate-200 overflow-hidden bg-slate-50`}
    />
  );
};
