import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ChapterManagementPage } from './ChapterManagementPage';
import * as chapterUtils from '../utils/chapterUtils';
import * as sectionUtils from '../utils/sectionUtils';

// Mock dependencies
vi.mock('../utils/chapterUtils', () => ({
  useChaptersCollection: vi.fn(),
  createChapter: vi.fn(),
  updateChapter: vi.fn(),
  deleteChapter: vi.fn(),
  toggleChapterStatus: vi.fn(),
}));

vi.mock('../utils/sectionUtils', () => ({
  fetchSectionsByChapter: vi.fn(),
  createSection: vi.fn(),
  deleteSection: vi.fn(),
  toggleSectionStatus: vi.fn(),
  normalizeSection: vi.fn(s => s),
}));

describe('ChapterManagementPage Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly and displays mocked chapters', async () => {
    // 1. Mock empty/loading state initially or mock populated data
    chapterUtils.useChaptersCollection.mockReturnValue({
      rows: [
        { id: 1, apiId: 1, title: 'Chapter 1', summary: 'Intro', sections: 1, status: 'Published' },
      ],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<ChapterManagementPage />);

    // Check if chapter title is rendered
    expect(screen.getByText('Chapter 1')).toBeTruthy();
    expect(screen.getByText('Intro • 1 sections')).toBeTruthy();
  });

  it('handles expanding chapter to view sections with nested contents', async () => {
    chapterUtils.useChaptersCollection.mockReturnValue({
      rows: [{ id: 1, apiId: 1, title: 'Chapter 1', summary: 'Intro', sections: 1, status: 'Published' }],
      isLoading: false,
    });

    // Mock the section fetch response to return our new Attached Contents structure
    sectionUtils.fetchSectionsByChapter.mockResolvedValue([
      {
        id: 10,
        title: 'Section A - What is Presence?',
        status: 'Published',
        type: 'Text', // keeping old types for stability just in case
        contents: [
          { id: 101, title: 'Understanding the Basics', type: 'Text', is_required: true },
          { id: 102, title: 'Audio Guided Meditation', type: 'Audio', is_required: false },
        ]
      }
    ]);

    render(<ChapterManagementPage />);

    // Click "View Sections"
    const viewBtn = screen.getByRole('button', { name: /View Sections/i });
    fireEvent.click(viewBtn);

    // Wait for sections to load
    await waitFor(() => {
      expect(screen.getByText('Section A - What is Presence?')).toBeTruthy();
    });

    // Verify Attached Contents are rendered
    expect(screen.getByText(/Attached Content \(2\)/i)).toBeTruthy();
    
    // Verify first content
    expect(screen.getByText(/Understanding the Basics/i)).toBeTruthy();
    // Verify second content
    expect(screen.getByText(/Audio Guided Meditation/i)).toBeTruthy();
  });
  
  it('handles sections without attached contents properly', async () => {
    chapterUtils.useChaptersCollection.mockReturnValue({
      rows: [{ id: 1, title: 'Chapter 2', summary: 'Intro 2', sections: 1, status: 'Published' }],
      isLoading: false,
    });

    sectionUtils.fetchSectionsByChapter.mockResolvedValue([
      {
        id: 20,
        title: 'Empty Section',
        status: 'Drafted',
        contents: [] // Test condition for empty content
      }
    ]);

    render(<ChapterManagementPage />);

    fireEvent.click(screen.getByRole('button', { name: /View Sections/i }));

    await waitFor(() => {
      expect(screen.getByText('Empty Section')).toBeTruthy();
    });

    // Should not render "Attached Content" wrapper at all
    const attachedHeader = screen.queryByText(/Attached Content/i);
    expect(attachedHeader).toBeNull();
  });

  it('strips 67KB Figma clipboard data-buffer metadata in sanitizeEditorHtml so 4-language translation succeeds', async () => {
    const { sanitizeEditorHtml } = await import('../utils/translateUtils');
    const figmaBuffer = 'ZmlnLWtpd2luAAAApIsAALX9'.repeat(2800);
    const rawPastedHtml = `<p><google-sheets-html-origin></google-sheets-html-origin></p><span data-metadata="<!--(figmeta)abc(/figmeta)-->"></span><span data-buffer="<!--(figma)${figmaBuffer}(/figma)-->"></span><p>A companion app for connected breast pumps.</p>`;
    expect(rawPastedHtml.length).toBeGreaterThan(65000);
    const cleaned = sanitizeEditorHtml(rawPastedHtml);
    expect(cleaned).toBe('<p>A companion app for connected breast pumps.</p>');
    expect(cleaned.length).toBeLessThan(100);
  });

  it('preserves font colors, Stabilo highlight colors, and open-source Google Fonts in sanitizeEditorHtml while mapping proprietary pasted fonts and stripping default black text', async () => {
    const { sanitizeEditorHtml, HIGHLIGHT_SWATCHES, TEXT_COLOR_SWATCHES, EDITOR_FONT_OPTIONS } = await import('../utils/translateUtils');
    expect(HIGHLIGHT_SWATCHES.length).toBe(6);
    expect(TEXT_COLOR_SWATCHES.length).toBe(7);
    expect(EDITOR_FONT_OPTIONS.length).toBe(10);
    expect(EDITOR_FONT_OPTIONS.some((f) => f.label.includes('Plus Jakarta Sans'))).toBe(true);
    expect(EDITOR_FONT_OPTIONS.some((f) => f.label.includes('Open Sans'))).toBe(true);
    expect(EDITOR_FONT_OPTIONS.some((f) => f.label.includes('Lora'))).toBe(true);
    expect(EDITOR_FONT_OPTIONS.some((f) => f.label.includes('Cormorant Garamond'))).toBe(true);
    expect(EDITOR_FONT_OPTIONS.every((f) => !/helvetica|calibri|times new roman|cambria|palatino/i.test(f.label))).toBe(true);

    const htmlWithColorHighlightAndFont =
      '<p><span style="background-color: rgb(254, 240, 138); font-family: Lora, serif; color: rgb(0, 0, 0);">Highlighted quote</span><span style="color: #B84A27; font-family: \'Plus Jakarta Sans\', sans-serif;">Pourquoi cette version fonctionne</span><font color="#1D5BA6" face="Calibri">Elle inclut sans enfermer :</font><span style="background-color: rgb(255, 255, 255);">Plain text</span></p>';
    const cleaned = sanitizeEditorHtml(htmlWithColorHighlightAndFont);
    expect(cleaned).toContain('background-color: rgb(254, 240, 138)');
    expect(cleaned).toContain("font-family: 'Lora', serif");
    expect(cleaned).toContain("font-family: 'Plus Jakarta Sans', sans-serif");
    expect(cleaned).toContain("font-family: 'Open Sans', sans-serif");
    expect(cleaned).toContain('color: #B84A27');
    expect(cleaned).toContain('color: #1D5BA6');
    expect(cleaned).not.toContain('Calibri');
    expect(cleaned).not.toContain('rgb(255, 255, 255)');
    expect(cleaned).not.toContain('color: rgb(0, 0, 0)');
  });
});
