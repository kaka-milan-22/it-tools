import categories from './categories.json';
import type { Tool, ToolCategory } from './tools.types';

const definitions = import.meta.glob<Tool>('./*/index.ts', { eager: true, import: 'tool' });

export const toolsByCategory: ToolCategory[] = Object.entries(categories).map(([name, directories]) => ({
  name,
  components: directories.map(directory => definitions[`./${directory}/index.ts`]),
}));

export const tools = toolsByCategory.flatMap(({ components }) => components);
export const toolsWithCategory = toolsByCategory.flatMap(({ components, name }) =>
  components.map(tool => ({ category: name, ...tool })),
);
