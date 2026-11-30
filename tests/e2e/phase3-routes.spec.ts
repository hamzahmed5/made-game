import { test, expect } from '@playwright/test';

/**
 * Phase 3 - Direct Route Validation
 * Tests Phase 3 directly by injecting saved game states that represent
 * different histories from Phase 1 and Phase 2.
 */

test.describe('Phase 3: Environmental Puzzle - Route Validation', () => {
  
  test('Route A: Protective History enters Phase 3 and shows cooperative UI', async ({ page }) => {
    await page.goto('/');
    
    // Inject Protective history state at Phase 3 start
    const protectiveState = {
      version: 1,
      phase: 'environmental-puzzle',
      state: {
        version: 1,
        stage: 'aftershock',
        stepIndex: 0,
        player: { x: 45, y: 86 },
        facing: 'right',
        traits: { trust: 65, empathy: 70, fear: 25, anger: 10, selfWorth: 70 },
        memories: [],
        learning: { associations: [], behaviors: [], observations: [] },
        choiceHistory: [],
        sourceProfile: {
          traits: { trust: 65, empathy: 70, fear: 25, anger: 10, selfWorth: 70 },
          memoryCount: 0,
          associationCount: 0,
          behaviorCount: 0,
          observationCount: 0,
          choiceCount: 0,
          participation: 'cooperate' as const,
          treatment: 'stop' as const,
          anticipation: 'watchful-willing' as const,
          signature: ''
        },
        solution: 'cooperative-lift' as const,
        relaySequence: [] as any[],
        relayMistakes: 0,
        resolution: null,
        flags: {
          blockageInspected: false,
          relayRestored: false,
          strengthRequested: false,
          historyRevealed: false,
          solutionPrepared: false,
          obstructionCleared: false,
          thresholdCrossed: false,
          puzzleComplete: false
        },
        creatureLine: ''
      }
    };
    
    (protectiveState.state as any).sourceProfile.signature = JSON.stringify({
      traits: protectiveState.state.traits,
      memories: protectiveState.state.memories,
      learning: protectiveState.state.learning,
      choiceHistory: protectiveState.state.choiceHistory,
      participation: protectiveState.state.sourceProfile.participation,
      treatment: protectiveState.state.sourceProfile.treatment,
      anticipation: protectiveState.state.sourceProfile.anticipation
    });
    
    await page.evaluate((state) => {
      localStorage.setItem('made_campaign_v1', JSON.stringify(state));
    }, protectiveState);
    
    await page.reload();
    
    // Verify title screen and continue button exist
    await expect(page.locator('button')).toContainText('Continue the night');
    await page.click('button:has-text("Continue the night")');
    await page.waitForTimeout(2000);
    
    // Verify Phase 3 environment loaded
    await expect(page.locator('.environmental-puzzle')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-phase="environmental-puzzle"]')).toBeVisible();
    
    // Verify correct solution type is set (cooperative-lift)
    const puzzleElement = page.locator('.environmental-puzzle');
    const puzzleClass = await puzzleElement.getAttribute('class');
    expect(puzzleClass).toContain('solution-cooperative-lift');
    
    // Verify HUD elements present
    await expect(page.locator('.mission-hud')).toBeVisible();
    await expect(page.locator('text=MADE')).toBeVisible();
  });

  test('Route B: Mixed History enters Phase 3 and shows guarded-lift solution', async ({ page }) => {
    await page.goto('/');
    
    const mixedState = {
      version: 1,
      phase: 'environmental-puzzle',
      state: {
        version: 1,
        stage: 'aftershock',
        stepIndex: 0,
        player: { x: 45, y: 86 },
        facing: 'right',
        traits: { trust: 45, empathy: 55, fear: 55, anger: 30, selfWorth: 50 },
        memories: [],
        learning: { associations: [], behaviors: [], observations: [] },
        choiceHistory: [],
        sourceProfile: {
          traits: { trust: 45, empathy: 55, fear: 55, anger: 30, selfWorth: 50 },
          memoryCount: 0,
          associationCount: 0,
          behaviorCount: 0,
          observationCount: 0,
          choiceCount: 0,
          participation: 'hesitate' as const,
          treatment: 'repeat' as const,
          anticipation: 'brace-for-sound' as const,
          signature: ''
        },
        solution: 'guarded-lift' as const,
        relaySequence: [] as any[],
        relayMistakes: 0,
        resolution: null,
        flags: {
          blockageInspected: false,
          relayRestored: false,
          strengthRequested: false,
          historyRevealed: false,
          solutionPrepared: false,
          obstructionCleared: false,
          thresholdCrossed: false,
          puzzleComplete: false
        },
        creatureLine: ''
      }
    };
    
    (mixedState.state as any).sourceProfile.signature = JSON.stringify({
      traits: mixedState.state.traits,
      memories: mixedState.state.memories,
      learning: mixedState.state.learning,
      choiceHistory: mixedState.state.choiceHistory,
      participation: mixedState.state.sourceProfile.participation,
      treatment: mixedState.state.sourceProfile.treatment,
      anticipation: mixedState.state.sourceProfile.anticipation
    });
    
    await page.evaluate((state) => {
      localStorage.setItem('made_campaign_v1', JSON.stringify(state));
    }, mixedState);
    
    await page.reload();
    await page.click('button:has-text("Continue the night")');
    await page.waitForTimeout(2000);
    
    // Verify Phase 3 environment
    await expect(page.locator('.environmental-puzzle')).toBeVisible({ timeout: 10000 });
    
    // Verify solution type is guarded-lift
    const puzzleElement = page.locator('.environmental-puzzle');
    const puzzleClass = await puzzleElement.getAttribute('class');
    expect(puzzleClass).toContain('solution-guarded-lift');
  });

  test('Route C: Wounded History enters Phase 3 and shows forceful-clearance solution', async ({ page }) => {
    await page.goto('/');
    
    const woundedState = {
      version: 1,
      phase: 'environmental-puzzle',
      state: {
        version: 1,
        stage: 'aftershock',
        stepIndex: 0,
        player: { x: 45, y: 86 },
        facing: 'right',
        traits: { trust: 20, empathy: 25, fear: 40, anger: 70, selfWorth: 30 },
        memories: [],
        learning: { associations: [], behaviors: [], observations: [] },
        choiceHistory: [],
        sourceProfile: {
          traits: { trust: 20, empathy: 25, fear: 40, anger: 70, selfWorth: 30 },
          memoryCount: 0,
          associationCount: 0,
          behaviorCount: 0,
          observationCount: 0,
          choiceCount: 0,
          participation: 'refuse-proximity' as const,
          treatment: 'intensify' as const,
          anticipation: 'pre-emptive-retreat' as const,
          signature: ''
        },
        solution: 'forceful-clearance' as const,
        relaySequence: [] as any[],
        relayMistakes: 0,
        resolution: null,
        flags: {
          blockageInspected: false,
          relayRestored: false,
          strengthRequested: false,
          historyRevealed: false,
          solutionPrepared: false,
          obstructionCleared: false,
          thresholdCrossed: false,
          puzzleComplete: false
        },
        creatureLine: ''
      }
    };
    
    (woundedState.state as any).sourceProfile.signature = JSON.stringify({
      traits: woundedState.state.traits,
      memories: woundedState.state.memories,
      learning: woundedState.state.learning,
      choiceHistory: woundedState.state.choiceHistory,
      participation: woundedState.state.sourceProfile.participation,
      treatment: woundedState.state.sourceProfile.treatment,
      anticipation: woundedState.state.sourceProfile.anticipation
    });
    
    await page.evaluate((state) => {
      localStorage.setItem('made_campaign_v1', JSON.stringify(state));
    }, woundedState);
    
    await page.reload();
    await page.click('button:has-text("Continue the night")');
    await page.waitForTimeout(2000);
    
    // Verify Phase 3 environment
    await expect(page.locator('.environmental-puzzle')).toBeVisible({ timeout: 10000 });
    
    // Verify solution type is forceful-clearance
    const puzzleElement = page.locator('.environmental-puzzle');
    const puzzleClass = await puzzleElement.getAttribute('class');
    expect(puzzleClass).toContain('solution-forceful-clearance');
  });

  test('Phase 3 UI and basic interaction works', async ({ page }) => {
    await page.goto('/');
    
    const testState = {
      version: 1,
      phase: 'environmental-puzzle',
      state: {
        version: 1,
        stage: 'approach-blockage',
        stepIndex: 1,
        player: { x: 45, y: 86 },
        facing: 'right',
        traits: { trust: 50, empathy: 50, fear: 30, anger: 20, selfWorth: 50 },
        memories: [],
        learning: { associations: [], behaviors: [], observations: [] },
        choiceHistory: [],
        sourceProfile: {
          traits: { trust: 50, empathy: 50, fear: 30, anger: 20, selfWorth: 50 },
          memoryCount: 0,
          associationCount: 0,
          behaviorCount: 0,
          observationCount: 0,
          choiceCount: 0,
          participation: 'cooperate' as const,
          treatment: 'stop' as const,
          anticipation: 'watchful-willing' as const,
          signature: ''
        },
        solution: 'cooperative-lift' as const,
        relaySequence: [] as any[],
        relayMistakes: 0,
        resolution: null,
        flags: {
          blockageInspected: false,
          relayRestored: false,
          strengthRequested: false,
          historyRevealed: false,
          solutionPrepared: false,
          obstructionCleared: false,
          thresholdCrossed: false,
          puzzleComplete: false
        },
        creatureLine: ''
      }
    };
    
    (testState.state as any).sourceProfile.signature = JSON.stringify({
      traits: testState.state.traits,
      memories: testState.state.memories,
      learning: testState.state.learning,
      choiceHistory: testState.state.choiceHistory,
      participation: testState.state.sourceProfile.participation,
      treatment: testState.state.sourceProfile.treatment,
      anticipation: testState.state.sourceProfile.anticipation
    });
    
    await page.evaluate((state) => {
      localStorage.setItem('made_campaign_v1', JSON.stringify(state));
    }, testState);
    
    await page.reload();
    await page.click('button:has-text("Continue the night")');
    await page.waitForTimeout(2000);
    
    // Verify HUD elements
    await expect(page.locator('.mission-hud')).toBeVisible();
    await expect(page.locator('.brand-lockup')).toContainText('MADE');
    await expect(page.locator('.objective-plaque')).toBeVisible();
    
    // Verify puzzle world
    await expect(page.locator('.puzzle-world')).toBeVisible();
    await expect(page.locator('.puzzle-carriage')).toBeVisible();
    
    // Verify creature and doctor actors exist
    await expect(page.locator('.puzzle-creature')).toBeVisible();
    await expect(page.locator('.puzzle-doctor')).toBeVisible();
    
    // Test keyboard movement (WASD)
    await page.keyboard.press('d');
    await page.waitForTimeout(100);
    
    // Test escape to open menu
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    await expect(page.locator('.opening-menu')).toBeVisible();
    
    // Close menu
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  });

  test('Relay interaction works on desktop', async ({ page }) => {
    await page.goto('/');
    
    const relayState = {
      version: 1,
      phase: 'environmental-puzzle',
      state: {
        version: 1,
        stage: 'restore-relay',
        stepIndex: 4,
        player: { x: 24, y: 86 },
        facing: 'right',
        traits: { trust: 50, empathy: 50, fear: 30, anger: 20, selfWorth: 50 },
        memories: [],
        learning: { associations: [], behaviors: [], observations: [] },
        choiceHistory: [],
        sourceProfile: {
          traits: { trust: 50, empathy: 50, fear: 30, anger: 20, selfWorth: 50 },
          memoryCount: 0,
          associationCount: 0,
          behaviorCount: 0,
          observationCount: 0,
          choiceCount: 0,
          participation: 'cooperate' as const,
          treatment: 'stop' as const,
          anticipation: 'watchful-willing' as const,
          signature: ''
        },
        solution: 'cooperative-lift' as const,
        relaySequence: [] as any[],
        relayMistakes: 0,
        resolution: null,
        flags: {
          blockageInspected: true,
          relayRestored: false,
          strengthRequested: false,
          historyRevealed: false,
          solutionPrepared: false,
          obstructionCleared: false,
          thresholdCrossed: false,
          puzzleComplete: false
        },
        creatureLine: ''
      }
    };
    
    (relayState.state as any).sourceProfile.signature = JSON.stringify({
      traits: relayState.state.traits,
      memories: relayState.state.memories,
      learning: relayState.state.learning,
      choiceHistory: relayState.state.choiceHistory,
      participation: relayState.state.sourceProfile.participation,
      treatment: relayState.state.sourceProfile.treatment,
      anticipation: relayState.state.sourceProfile.anticipation
    });
    
    await page.evaluate((state) => {
      localStorage.setItem('made_campaign_v1', JSON.stringify(state));
    }, relayState);
    
    await page.reload();
    await page.click('button:has-text("Continue the night")');
    await page.waitForTimeout(2000);
    
    // Verify relay is visible and active
    await expect(page.locator('.counterweight-relay')).toBeVisible();
    await expect(page.locator('.counterweight-relay.is-active')).toBeVisible();
    
    // Verify relay controls exist
    await expect(page.locator('button:has-text("Ground coil")')).toBeVisible();
    await expect(page.locator('button:has-text("Lock brake")')).toBeVisible();
    await expect(page.locator('button:has-text("Prime lift")')).toBeVisible();
    
    // Click first control
    await page.click('button:has-text("Ground coil")');
    await page.waitForTimeout(600);
    
    // Verify one step marked as done
    const doneSteps = await page.locator('.relay-control.is-done').count();
    expect(doneSteps).toBe(1);
    
    // Click second control
    await page.click('button:has-text("Lock brake")');
    await page.waitForTimeout(600);
    
    // Verify two steps done
    const doneSteps2 = await page.locator('.relay-control.is-done').count();
    expect(doneSteps2).toBe(2);
    
    // Click third control
    await page.click('button:has-text("Prime lift")');
    await page.waitForTimeout(600);
    
    // Verify relay shows restored
    await expect(page.locator('text=TENSION HELD')).toBeVisible();
  });
});

