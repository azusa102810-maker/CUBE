/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RubiksCanvas } from './components/RubiksCanvas';

export default function App() {
  return (
    <main id="app-root" className="w-screen h-screen overflow-hidden bg-slate-950 flex flex-col">
      <RubiksCanvas />
    </main>
  );
}

