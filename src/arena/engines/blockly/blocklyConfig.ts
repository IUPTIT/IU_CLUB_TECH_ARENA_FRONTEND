import * as Blockly from 'blockly/core';
import * as BlocklyPython from 'blockly/python';
import 'blockly/blocks';
import * as EnNs from 'blockly/msg/en';
import * as ViNs from 'blockly/msg/vi';

const BlocklyCore: typeof Blockly =
  (Blockly as unknown as { default?: typeof Blockly }).default ?? Blockly;
const PythonCore: typeof BlocklyPython =
  (BlocklyPython as unknown as { default?: typeof BlocklyPython }).default ?? BlocklyPython;
const { Order, pythonGenerator } = PythonCore;
const En =
  (EnNs as unknown as { default?: Record<string, string> }).default ??
  (EnNs as unknown as Record<string, string>);
const Vi =
  (ViNs as unknown as { default?: Record<string, string> }).default ??
  (ViNs as unknown as Record<string, string>);

export type BlocklyModeKey =
  | 'puzzle'
  | 'maze'
  | 'bird'
  | 'turtle_square'
  | 'turtle_hexagon'
  | 'turtle_star'
  | 'ifttt_fan'
  | 'ifttt_garden'
  | 'udu_card'
  | 'udu_bus';

export const RIPT_CATEGORY_COLORS = {
  eventsIo: '#F59E0B',
  control: '#EA580C',
  logic: '#0284C7',
  variables: '#DC2626',
  mathText: '#16A34A',
  turtle: '#0F766E',
  maze: '#1D4ED8',
  bird: '#0F2942',
  puzzle: '#0F766E',
} as const;

let registered = false;
let riptZelosTheme: Blockly.Theme | null = null;

export function getRiptZelosTheme(): Blockly.Theme {
  if (riptZelosTheme) return riptZelosTheme;
  riptZelosTheme = BlocklyCore.Theme.defineTheme('riptZelos', {
    name: 'riptZelos',
    base: BlocklyCore.Themes.Zelos,
    blockStyles: {
      logic_blocks: { colourPrimary: RIPT_CATEGORY_COLORS.logic },
      loop_blocks: { colourPrimary: RIPT_CATEGORY_COLORS.control },
      math_blocks: { colourPrimary: RIPT_CATEGORY_COLORS.mathText },
      text_blocks: { colourPrimary: RIPT_CATEGORY_COLORS.mathText },
      variable_blocks: { colourPrimary: RIPT_CATEGORY_COLORS.variables },
      variable_dynamic_blocks: { colourPrimary: RIPT_CATEGORY_COLORS.variables },
    },
    categoryStyles: {
      events_io_cat: { colour: RIPT_CATEGORY_COLORS.eventsIo },
      control_cat: { colour: RIPT_CATEGORY_COLORS.control },
      logic_cat: { colour: RIPT_CATEGORY_COLORS.logic },
      variable_cat: { colour: RIPT_CATEGORY_COLORS.variables },
      math_text_cat: { colour: RIPT_CATEGORY_COLORS.mathText },
      turtle_cat: { colour: RIPT_CATEGORY_COLORS.turtle },
      maze_cat: { colour: RIPT_CATEGORY_COLORS.maze },
      bird_cat: { colour: RIPT_CATEGORY_COLORS.bird },
      puzzle_cat: { colour: RIPT_CATEGORY_COLORS.puzzle },
    },
    componentStyles: {
      workspaceBackgroundColour: '#F8FAFC',
      toolboxBackgroundColour: '#FFFFFF',
      toolboxForegroundColour: '#0F2942',
      flyoutBackgroundColour: '#F1F5F9',
      flyoutForegroundColour: '#0F2942',
      flyoutOpacity: 0.96,
      scrollbarColour: '#CBD5E1',
      insertionMarkerColour: '#0F2942',
      insertionMarkerOpacity: 0.25,
    },
    startHats: true,
  });
  return riptZelosTheme;
}

export function ensureRiptBlocklyRegistered() {
  if (registered) return;
  registered = true;

  // Apply English fallback first so every ARIA/Msg key exists, then Vietnamese localization
  const mergedLocale: Record<string, string> = {
    ...En,
    ...Vi,
    NEW_VARIABLE: 'Tạo biến mới...',
    NEW_VARIABLE_TITLE: 'Tên biến mới:',
    RENAME_VARIABLE: 'Đổi tên biến...',
    DELETE_VARIABLE: 'Xóa biến "%1"',
  };
  BlocklyCore.setLocale(mergedLocale);

  // Align controls_if (Điều khiển) color to Scratch 3.0 Control Orange (#EA580C)
  // so Sky Blue (#0284C7) Logic comparison hexagons pop cleanly inside it
  const controlsIfDef = BlocklyCore.Blocks['controls_if'];
  if (controlsIfDef && typeof controlsIfDef.init === 'function') {
    const origInit = controlsIfDef.init;
    controlsIfDef.init = function (this: Blockly.Block) {
      origInit.call(this);
      this.setStyle('loop_blocks');
    };
  }

  // =========================================================================
  // 1. SỰ KIỆN & NHẬP/XUẤT (#F59E0B) — ATOMIC BLOCKS
  // =========================================================================
  BlocklyCore.Blocks['ript_program_start'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Khi chương trình chạy');
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.eventsIo);
      this.setTooltip('Khối bắt đầu chương trình. Ghép các thẻ lệnh nối tiếp ngay bên dưới khối này.');
      this.hat = 'cap';
    },
  };
  pythonGenerator.forBlock['ript_program_start'] = () => '# Khi chương trình chạy\n';

  BlocklyCore.Blocks['ript_read_int'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Đọc số nguyên từ đầu vào');
      this.setOutput(true, 'Number');
      this.setColour(RIPT_CATEGORY_COLORS.eventsIo);
      this.setTooltip('Đọc 1 số nguyên từ đầu vào chuẩn: int(input()).');
    },
  };
  pythonGenerator.forBlock['ript_read_int'] = () => ['int(input())', Order.FUNCTION_CALL];

  BlocklyCore.Blocks['ript_read_str'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Đọc chuỗi từ đầu vào');
      this.setOutput(true, 'String');
      this.setColour(RIPT_CATEGORY_COLORS.eventsIo);
      this.setTooltip('Đọc 1 dòng văn bản từ đầu vào chuẩn: input().strip().');
    },
  };
  pythonGenerator.forBlock['ript_read_str'] = () => ['input().strip()', Order.FUNCTION_CALL];

  BlocklyCore.Blocks['ript_read_sensor'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Đọc cảm biến')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['nhiệt độ t (°C)', 'temp'],
            ['độ ẩm h (%)', 'humidity'],
            ['tiếng ồn (dB)', 'noise'],
          ]),
          'SENSOR'
        );
      this.setOutput(true, 'Number');
      this.setColour(RIPT_CATEGORY_COLORS.eventsIo);
      this.setTooltip('Đọc giá trị số nguyên từ cảm biến AIoT: int(input()).');
    },
  };
  pythonGenerator.forBlock['ript_read_sensor'] = () => ['int(input())', Order.FUNCTION_CALL];

  BlocklyCore.Blocks['ript_print'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('VALUE').appendField('In ra kết quả');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.eventsIo);
      this.setTooltip('In một số, biến hoặc chuỗi ra đầu ra: print(...).');
    },
  };
  pythonGenerator.forBlock['ript_print'] = (block, generator) => {
    const val = generator.valueToCode(block, 'VALUE', Order.NONE) || '""';
    return `print(${val})\n`;
  };

  BlocklyCore.Blocks['ript_device_cmd'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Xuất lệnh thiết bị')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['"BAT_QUAT"', 'BAT_QUAT'],
            ['"TAT_QUAT"', 'TAT_QUAT'],
            ['"BAT_BOM"', 'BAT_BOM'],
            ['"TAT_BOM"', 'TAT_BOM'],
            ['"HOP LE"', 'HOP LE'],
            ['"SAI"', 'SAI'],
          ]),
          'CMD'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.eventsIo);
      this.setTooltip('Gửi lệnh điều khiển thiết bị hoặc phản hồi chuẩn: print("...").');
    },
  };
  pythonGenerator.forBlock['ript_device_cmd'] = (block) =>
    `print("${block.getFieldValue('CMD')}")\n`;

  // =========================================================================
  // 2. TOÁN HỌC & CHUỖI BỔ SUNG (#16A34A) — ATOMIC BLOCKS
  // =========================================================================
  BlocklyCore.Blocks['ript_math_minmax'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('A')
        .setCheck('Number')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['lớn nhất', 'max'],
            ['nhỏ nhất', 'min'],
          ]),
          'OP'
        )
        .appendField('của');
      this.appendValueInput('B').setCheck('Number').appendField('và');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(RIPT_CATEGORY_COLORS.mathText);
      this.setTooltip('Trả về giá trị lớn nhất max(a, b) hoặc nhỏ nhất min(a, b).');
    },
  };
  pythonGenerator.forBlock['ript_math_minmax'] = (block, generator) => {
    const op = block.getFieldValue('OP') === 'min' ? 'min' : 'max';
    const a = generator.valueToCode(block, 'A', Order.NONE) || '0';
    const b = generator.valueToCode(block, 'B', Order.NONE) || '0';
    return [`${op}(${a}, ${b})`, Order.FUNCTION_CALL];
  };

  BlocklyCore.Blocks['ript_str_prefix2'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('TEXT').setCheck('String').appendField('2 ký tự đầu của');
      this.setInputsInline(true);
      this.setOutput(true, 'String');
      this.setColour(RIPT_CATEGORY_COLORS.mathText);
      this.setTooltip('Lấy 2 ký tự đầu tiên của chuỗi: str(s)[:2].');
    },
  };
  pythonGenerator.forBlock['ript_str_prefix2'] = (block, generator) => {
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    return [`str(${text})[:2]`, Order.MEMBER];
  };

  BlocklyCore.Blocks['ript_str_slice'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('TEXT').setCheck('String').appendField('cắt chuỗi');
      this.appendValueInput('START').setCheck('Number').appendField('từ');
      this.appendValueInput('END').setCheck('Number').appendField('đến');
      this.setInputsInline(true);
      this.setOutput(true, 'String');
      this.setColour(RIPT_CATEGORY_COLORS.mathText);
      this.setTooltip('Cắt chuỗi con từ chỉ số bắt đầu (0-based) đến trước chỉ số kết thúc: str(s)[a:b].');
    },
  };
  pythonGenerator.forBlock['ript_str_slice'] = (block, generator) => {
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    const start = generator.valueToCode(block, 'START', Order.NONE) || '0';
    const end = generator.valueToCode(block, 'END', Order.NONE) || '0';
    return [`str(${text})[int(${start}):int(${end})]`, Order.MEMBER];
  };

  BlocklyCore.Blocks['ript_str_isdigit'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('TEXT').setCheck('String');
      this.appendDummyInput().appendField('có phải toàn chữ số?');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(RIPT_CATEGORY_COLORS.mathText);
      this.setTooltip('Kiểm tra chuỗi có gồm toàn các ký tự số 0–9 hay không: str(s).isdigit().');
    },
  };
  pythonGenerator.forBlock['ript_str_isdigit'] = (block, generator) => {
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    return [`str(${text}).isdigit()`, Order.FUNCTION_CALL];
  };

  // =========================================================================
  // 3. BÚT VẼ TURTLE (#0F766E) — ATOMIC BLOCKS
  // =========================================================================
  BlocklyCore.Blocks['ript_turtle_forward'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Tiến thẳng')
        .appendField(new BlocklyCore.FieldNumber(75, 1, 300), 'DIST')
        .appendField('px');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.turtle);
    },
  };
  pythonGenerator.forBlock['ript_turtle_forward'] = (block) => `forward(${block.getFieldValue('DIST')})\n`;

  BlocklyCore.Blocks['ript_turtle_backward'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Lùi lại')
        .appendField(new BlocklyCore.FieldNumber(50, 1, 300), 'DIST')
        .appendField('px');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.turtle);
    },
  };
  pythonGenerator.forBlock['ript_turtle_backward'] = (block) => `backward(${block.getFieldValue('DIST')})\n`;

  BlocklyCore.Blocks['ript_turtle_turn'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Rẽ')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['phải', 'right'],
            ['trái', 'left'],
          ]),
          'DIR'
        )
        .appendField(new BlocklyCore.FieldNumber(60, 0, 360), 'DEG')
        .appendField('độ');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.turtle);
    },
  };
  pythonGenerator.forBlock['ript_turtle_turn'] = (block) =>
    `${block.getFieldValue('DIR')}(${block.getFieldValue('DEG')})\n`;

  BlocklyCore.Blocks['ript_turtle_color'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Đặt màu nét')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['Xanh AIoT (#0F766E)', '#0F766E'],
            ['Xanh UDU (#1D4ED8)', '#1D4ED8'],
            ['Đỏ PTIT (#C8102E)', '#C8102E'],
            ['Navy RIPT (#0F2942)', '#0F2942'],
          ]),
          'COLOR'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.turtle);
    },
  };
  pythonGenerator.forBlock['ript_turtle_color'] = (block) => `color("${block.getFieldValue('COLOR')}")\n`;

  BlocklyCore.Blocks['ript_turtle_pen'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Bút vẽ:')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['Hạ bút (vẽ)', 'pendown()'],
            ['Nhấc bút (di chuyển)', 'penup()'],
          ]),
          'STATE'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.turtle);
    },
  };
  pythonGenerator.forBlock['ript_turtle_pen'] = (block) => `${block.getFieldValue('STATE')}\n`;

  // =========================================================================
  // 4. ROBOT BYTE — MAZE (#1D4ED8) — ATOMIC BLOCKS
  // =========================================================================
  BlocklyCore.Blocks['ript_maze_move'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Tiến 1 ô');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.maze);
    },
  };
  pythonGenerator.forBlock['ript_maze_move'] = () => 'tien()\n';

  BlocklyCore.Blocks['ript_maze_turn'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Rẽ')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['trái 90°', 're_trai()'],
            ['phải 90°', 're_phai()'],
          ]),
          'DIR'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.maze);
    },
  };
  pythonGenerator.forBlock['ript_maze_turn'] = (block) => `${block.getFieldValue('DIR')}\n`;

  BlocklyCore.Blocks['ript_maze_sensor'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Có đường')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['phía trước', 'co_duong_truoc()'],
            ['bên trái', 'co_duong_trai()'],
            ['bên phải', 'co_duong_phai()'],
          ]),
          'DIR'
        );
      this.setOutput(true, 'Boolean');
      this.setColour(RIPT_CATEGORY_COLORS.maze);
      this.setTooltip('Cảm biến đường đi trả về Đúng nếu ô kế tiếp không có tường.');
    },
  };
  pythonGenerator.forBlock['ript_maze_sensor'] = (block) => [
    block.getFieldValue('DIR'),
    Order.FUNCTION_CALL,
  ];

  BlocklyCore.Blocks['ript_maze_at_goal'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Đã tới đích?');
      this.setOutput(true, 'Boolean');
      this.setColour(RIPT_CATEGORY_COLORS.maze);
      this.setTooltip('Trả về Đúng khi Robot Byte đã chạm ô trạm nguồn đích.');
    },
  };
  pythonGenerator.forBlock['ript_maze_at_goal'] = () => ['da_den_dich()', Order.FUNCTION_CALL];

  // =========================================================================
  // 5. DRONE CÚ ĐÊM — BIRD (#0F2942) — ATOMIC BLOCKS
  // =========================================================================
  BlocklyCore.Blocks['ript_bird_fly'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Bay theo hướng')
        .appendField(new BlocklyCore.FieldNumber(90, 0, 359), 'DEG')
        .appendField('°');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.bird);
      this.setTooltip('0°: Sang phải · 90°: Lên trên · 180°: Sang trái · 270°: Xuống dưới.');
    },
  };
  pythonGenerator.forBlock['ript_bird_fly'] = (block) => `bay_huong(${block.getFieldValue('DEG')})\n`;

  BlocklyCore.Blocks['ript_bird_x'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Tọa độ X');
      this.setOutput(true, 'Number');
      this.setColour(RIPT_CATEGORY_COLORS.bird);
    },
  };
  pythonGenerator.forBlock['ript_bird_x'] = () => ['x', Order.ATOMIC];

  BlocklyCore.Blocks['ript_bird_y'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Tọa độ Y');
      this.setOutput(true, 'Number');
      this.setColour(RIPT_CATEGORY_COLORS.bird);
    },
  };
  pythonGenerator.forBlock['ript_bird_y'] = () => ['y', Order.ATOMIC];

  BlocklyCore.Blocks['ript_bird_has_data'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('Đã thu dữ liệu?');
      this.setOutput(true, 'Boolean');
      this.setColour(RIPT_CATEGORY_COLORS.bird);
    },
  };
  pythonGenerator.forBlock['ript_bird_has_data'] = () => ['da_thu_du_lieu()', Order.FUNCTION_CALL];

  // =========================================================================
  // 6. BLOCKLY PUZZLE (Chặng Làm quen Lab V1 - 30 giây nhận diện AIoT & UDU)
  // =========================================================================
  BlocklyCore.Blocks['ript_puzzle_group'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Nhánh')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['AIoT (Cảm biến & Tự động hóa)', 'AIoT'],
            ['UDU (Ứng dụng & Dữ liệu)', 'UDU'],
          ]),
          'TRACK'
        );
      this.appendStatementInput('ITEMS').setCheck(null).appendField('Gắn các khối thuộc nhánh này:');
      this.setColour('#0F2942');
    },
  };
  pythonGenerator.forBlock['ript_puzzle_group'] = (block, generator) => {
    const track = block.getFieldValue('TRACK');
    const items = generator.statementToCode(block, 'ITEMS');
    return `# ${track}\n${items}`;
  };

  BlocklyCore.Blocks['ript_puzzle_item'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Thiết bị / Dữ liệu:')
        .appendField(
          new BlocklyCore.FieldDropdown([
            ['Cảm biến Nhiệt độ (°C)', 'AIoT:TEMP'],
            ['Cảm biến Hồng ngoại (Đếm người)', 'AIoT:IR'],
            ['Cảm biến Ánh sáng (Lux)', 'AIoT:LUX'],
            ['Bản tin JSON / KEY:VALUE', 'UDU:JSON'],
            ['Chuỗi mã thẻ HS123456', 'UDU:STR'],
            ['Số nguyên hàng chờ căng tin', 'UDU:INT'],
          ]),
          'ITEM'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(RIPT_CATEGORY_COLORS.puzzle);
    },
  };
  pythonGenerator.forBlock['ript_puzzle_item'] = (block) =>
    `match("${block.getFieldValue('ITEM')}")\n`;
}

// =========================================================================
// CATEGORY TOOLBOX (SCRATCH 3.0 ON ZELOS — AUTO-CLOSE FLYOUT)
// =========================================================================
export function getToolboxForMode(mode: BlocklyModeKey) {
  if (mode === 'puzzle') {
    return {
      kind: 'categoryToolbox',
      contents: [
        {
          kind: 'category',
          name: 'Ghép cặp AIoT / UDU',
          categorystyle: 'puzzle_cat',
          contents: [
            { kind: 'block', type: 'ript_puzzle_group' },
            { kind: 'block', type: 'ript_puzzle_item' },
          ],
        },
      ],
    };
  }

  const baseCategories: Record<string, unknown>[] = [
    {
      kind: 'category',
      name: 'Sự kiện & Nhập/Xuất',
      categorystyle: 'events_io_cat',
      contents: [
        { kind: 'block', type: 'ript_program_start' },
        { kind: 'block', type: 'ript_read_int' },
        { kind: 'block', type: 'ript_read_str' },
        { kind: 'block', type: 'ript_read_sensor' },
        {
          kind: 'block',
          type: 'ript_print',
          inputs: {
            VALUE: { shadow: { type: 'text', fields: { TEXT: 'HOP LE' } } },
          },
        },
        { kind: 'block', type: 'ript_device_cmd' },
      ],
    },
    {
      kind: 'category',
      name: 'Điều khiển',
      categorystyle: 'control_cat',
      contents: [
        { kind: 'block', type: 'controls_if' },
        {
          kind: 'block',
          type: 'controls_if',
          extraState: { hasElse: true },
        },
        {
          kind: 'block',
          type: 'controls_repeat_ext',
          inputs: {
            TIMES: { shadow: { type: 'math_number', fields: { NUM: 4 } } },
          },
        },
        { kind: 'block', type: 'controls_whileUntil' },
      ],
    },
    {
      kind: 'category',
      name: 'Logic & So sánh',
      categorystyle: 'logic_cat',
      contents: [
        {
          kind: 'block',
          type: 'logic_compare',
          fields: { OP: 'GTE' },
        },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' },
        { kind: 'block', type: 'logic_boolean' },
      ],
    },
    {
      kind: 'category',
      name: 'Biến số',
      categorystyle: 'variable_cat',
      custom: 'VARIABLE',
    },
    {
      kind: 'category',
      name: 'Toán học & Chuỗi',
      categorystyle: 'math_text_cat',
      contents: [
        { kind: 'block', type: 'math_number', fields: { NUM: 0 } },
        {
          kind: 'block',
          type: 'math_arithmetic',
          inputs: {
            A: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            B: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        {
          kind: 'block',
          type: 'math_modulo',
          inputs: {
            DIVIDEND: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
            DIVISOR: { shadow: { type: 'math_number', fields: { NUM: 3 } } },
          },
        },
        {
          kind: 'block',
          type: 'ript_math_minmax',
          inputs: {
            A: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            B: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
          },
        },
        { kind: 'block', type: 'text', fields: { TEXT: '' } },
        {
          kind: 'block',
          type: 'text_length',
          inputs: {
            VALUE: { shadow: { type: 'text', fields: { TEXT: 'HS123456' } } },
          },
        },
        {
          kind: 'block',
          type: 'ript_str_prefix2',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'HS123456' } } },
          },
        },
        {
          kind: 'block',
          type: 'ript_str_slice',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'HS123456' } } },
            START: { shadow: { type: 'math_number', fields: { NUM: 2 } } },
            END: { shadow: { type: 'math_number', fields: { NUM: 8 } } },
          },
        },
        {
          kind: 'block',
          type: 'ript_str_isdigit',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: '123456' } } },
          },
        },
      ],
    },
  ];

  // Mode-specific 6th category (only shown on matching problem type!)
  if (mode.startsWith('turtle_')) {
    baseCategories.push({
      kind: 'category',
      name: 'Bút vẽ Turtle',
      categorystyle: 'turtle_cat',
      contents: [
        { kind: 'block', type: 'ript_turtle_forward', fields: { DIST: 75 } },
        { kind: 'block', type: 'ript_turtle_backward', fields: { DIST: 50 } },
        { kind: 'block', type: 'ript_turtle_turn', fields: { DIR: 'right', DEG: 60 } },
        { kind: 'block', type: 'ript_turtle_color' },
        { kind: 'block', type: 'ript_turtle_pen' },
      ],
    });
  } else if (mode === 'maze') {
    baseCategories.push({
      kind: 'category',
      name: 'Robot Byte',
      categorystyle: 'maze_cat',
      contents: [
        { kind: 'block', type: 'ript_maze_move' },
        { kind: 'block', type: 'ript_maze_turn', fields: { DIR: 're_phai()' } },
        { kind: 'block', type: 'ript_maze_sensor', fields: { DIR: 'co_duong_phai()' } },
        { kind: 'block', type: 'ript_maze_at_goal' },
      ],
    });
  } else if (mode === 'bird') {
    baseCategories.push({
      kind: 'category',
      name: 'Drone Cú Đêm',
      categorystyle: 'bird_cat',
      contents: [
        { kind: 'block', type: 'ript_bird_fly', fields: { DEG: 90 } },
        { kind: 'block', type: 'ript_bird_x' },
        { kind: 'block', type: 'ript_bird_y' },
        { kind: 'block', type: 'ript_bird_has_data' },
      ],
    });
  }

  return {
    kind: 'categoryToolbox',
    contents: baseCategories,
  };
}

function getSuggestedVariables(mode: BlocklyModeKey): { name: string; id: string }[] {
  switch (mode) {
    case 'ifttt_fan':
      return [{ name: 't', id: 'var_t' }];
    case 'ifttt_garden':
      return [{ name: 'h', id: 'var_h' }];
    case 'udu_card':
      return [{ name: 'ma_the', id: 'var_ma_the' }];
    case 'udu_bus':
      return [
        { name: 'km', id: 'var_km' },
        { name: 'cuoc', id: 'var_cuoc' },
      ];
    default:
      return [{ name: 'dem', id: 'var_dem' }];
  }
}

// =========================================================================
// EMPTY STARTER WORKSPACE — ONLY THE START HAT BLOCK (+ SUGGESTED VARIABLES)
// =========================================================================
export function getStarterWorkspaceState(mode: BlocklyModeKey): Record<string, unknown> {
  if (mode === 'puzzle') {
    return {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_puzzle_group',
            x: 32,
            y: 28,
            fields: { TRACK: 'AIoT' },
          },
          {
            type: 'ript_puzzle_group',
            x: 32,
            y: 170,
            fields: { TRACK: 'UDU' },
          },
        ],
      },
    };
  }

  return {
    variables: getSuggestedVariables(mode),
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'ript_program_start',
          x: 40,
          y: 36,
        },
      ],
    },
  };
}

// =========================================================================
// GENUINE MULTI-BLOCK REFERENCE SOLUTIONS BUILT FROM ATOMIC SCRATCH BLOCKS
// =========================================================================
export function getSolutionWorkspaceState(mode: BlocklyModeKey): Record<string, unknown> {
  // 1. Điều khiển quạt lớp học (AIoT): 8+ atomic blocks nested properly
  if (mode === 'ifttt_fan') {
    return {
      variables: [{ name: 't', id: 'var_t' }],
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 40,
            y: 32,
            next: {
              block: {
                type: 'variables_set',
                fields: { VAR: { id: 'var_t' } },
                inputs: {
                  VALUE: {
                    block: {
                      type: 'ript_read_sensor',
                      fields: { SENSOR: 'temp' },
                    },
                  },
                },
                next: {
                  block: {
                    type: 'controls_if',
                    extraState: { hasElse: true },
                    inputs: {
                      IF0: {
                        block: {
                          type: 'logic_compare',
                          fields: { OP: 'GTE' },
                          inputs: {
                            A: {
                              block: {
                                type: 'variables_get',
                                fields: { VAR: { id: 'var_t' } },
                              },
                            },
                            B: {
                              block: {
                                type: 'math_number',
                                fields: { NUM: 30 },
                              },
                            },
                          },
                        },
                      },
                      DO0: {
                        block: {
                          type: 'ript_device_cmd',
                          fields: { CMD: 'BAT_QUAT' },
                        },
                      },
                      ELSE: {
                        block: {
                          type: 'ript_device_cmd',
                          fields: { CMD: 'TAT_QUAT' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 2. Tưới vườn tự động (AIoT): 8+ atomic blocks
  if (mode === 'ifttt_garden') {
    return {
      variables: [{ name: 'h', id: 'var_h' }],
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 40,
            y: 32,
            next: {
              block: {
                type: 'variables_set',
                fields: { VAR: { id: 'var_h' } },
                inputs: {
                  VALUE: {
                    block: {
                      type: 'ript_read_sensor',
                      fields: { SENSOR: 'humidity' },
                    },
                  },
                },
                next: {
                  block: {
                    type: 'controls_if',
                    extraState: { hasElse: true },
                    inputs: {
                      IF0: {
                        block: {
                          type: 'logic_compare',
                          fields: { OP: 'LT' },
                          inputs: {
                            A: {
                              block: {
                                type: 'variables_get',
                                fields: { VAR: { id: 'var_h' } },
                              },
                            },
                            B: {
                              block: {
                                type: 'math_number',
                                fields: { NUM: 40 },
                              },
                            },
                          },
                        },
                      },
                      DO0: {
                        block: {
                          type: 'ript_device_cmd',
                          fields: { CMD: 'BAT_BOM' },
                        },
                      },
                      ELSE: {
                        block: {
                          type: 'ript_device_cmd',
                          fields: { CMD: 'TAT_BOM' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 3. Thẻ học sinh thông minh (UDU): 18 atomic blocks (len == 8 AND prefix2 == "HS" AND slice(2,8).isdigit())
  if (mode === 'udu_card') {
    return {
      variables: [{ name: 'ma_the', id: 'var_ma_the' }],
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 32,
            y: 28,
            next: {
              block: {
                type: 'variables_set',
                fields: { VAR: { id: 'var_ma_the' } },
                inputs: {
                  VALUE: {
                    block: { type: 'ript_read_str' },
                  },
                },
                next: {
                  block: {
                    type: 'controls_if',
                    extraState: { hasElse: true },
                    inputs: {
                      IF0: {
                        block: {
                          type: 'logic_operation',
                          fields: { OP: 'AND' },
                          inputs: {
                            A: {
                              block: {
                                type: 'logic_compare',
                                fields: { OP: 'EQ' },
                                inputs: {
                                  A: {
                                    block: {
                                      type: 'text_length',
                                      inputs: {
                                        VALUE: {
                                          block: {
                                            type: 'variables_get',
                                            fields: { VAR: { id: 'var_ma_the' } },
                                          },
                                        },
                                      },
                                    },
                                  },
                                  B: {
                                    block: { type: 'math_number', fields: { NUM: 8 } },
                                  },
                                },
                              },
                            },
                            B: {
                              block: {
                                type: 'logic_operation',
                                fields: { OP: 'AND' },
                                inputs: {
                                  A: {
                                    block: {
                                      type: 'logic_compare',
                                      fields: { OP: 'EQ' },
                                      inputs: {
                                        A: {
                                          block: {
                                            type: 'ript_str_prefix2',
                                            inputs: {
                                              TEXT: {
                                                block: {
                                                  type: 'variables_get',
                                                  fields: { VAR: { id: 'var_ma_the' } },
                                                },
                                              },
                                            },
                                          },
                                        },
                                        B: {
                                          block: { type: 'text', fields: { TEXT: 'HS' } },
                                        },
                                      },
                                    },
                                  },
                                  B: {
                                    block: {
                                      type: 'ript_str_isdigit',
                                      inputs: {
                                        TEXT: {
                                          block: {
                                            type: 'ript_str_slice',
                                            inputs: {
                                              TEXT: {
                                                block: {
                                                  type: 'variables_get',
                                                  fields: { VAR: { id: 'var_ma_the' } },
                                                },
                                              },
                                              START: {
                                                block: { type: 'math_number', fields: { NUM: 2 } },
                                              },
                                              END: {
                                                block: { type: 'math_number', fields: { NUM: 8 } },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                      DO0: {
                        block: {
                          type: 'ript_print',
                          inputs: {
                            VALUE: { block: { type: 'text', fields: { TEXT: 'HOP LE' } } },
                          },
                        },
                      },
                      ELSE: {
                        block: {
                          type: 'ript_print',
                          inputs: {
                            VALUE: { block: { type: 'text', fields: { TEXT: 'SAI' } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 4. Tính cước xe buýt (UDU): 16 atomic blocks with variables km & cuoc
  if (mode === 'udu_bus') {
    return {
      variables: [
        { name: 'km', id: 'var_km' },
        { name: 'cuoc', id: 'var_cuoc' },
      ],
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 36,
            y: 28,
            next: {
              block: {
                type: 'variables_set',
                fields: { VAR: { id: 'var_km' } },
                inputs: {
                  VALUE: { block: { type: 'ript_read_int' } },
                },
                next: {
                  block: {
                    type: 'controls_if',
                    extraState: { hasElse: true },
                    inputs: {
                      IF0: {
                        block: {
                          type: 'logic_compare',
                          fields: { OP: 'LTE' },
                          inputs: {
                            A: { block: { type: 'variables_get', fields: { VAR: { id: 'var_km' } } } },
                            B: { block: { type: 'math_number', fields: { NUM: 5 } } },
                          },
                        },
                      },
                      DO0: {
                        block: {
                          type: 'variables_set',
                          fields: { VAR: { id: 'var_cuoc' } },
                          inputs: {
                            VALUE: { block: { type: 'math_number', fields: { NUM: 7000 } } },
                          },
                        },
                      },
                      ELSE: {
                        block: {
                          type: 'variables_set',
                          fields: { VAR: { id: 'var_cuoc' } },
                          inputs: {
                            VALUE: {
                              block: {
                                type: 'math_arithmetic',
                                fields: { OP: 'ADD' },
                                inputs: {
                                  A: { block: { type: 'math_number', fields: { NUM: 7000 } } },
                                  B: {
                                    block: {
                                      type: 'math_arithmetic',
                                      fields: { OP: 'MULTIPLY' },
                                      inputs: {
                                        A: {
                                          block: {
                                            type: 'math_arithmetic',
                                            fields: { OP: 'MINUS' },
                                            inputs: {
                                              A: {
                                                block: {
                                                  type: 'variables_get',
                                                  fields: { VAR: { id: 'var_km' } },
                                                },
                                              },
                                              B: { block: { type: 'math_number', fields: { NUM: 5 } } },
                                            },
                                          },
                                        },
                                        B: { block: { type: 'math_number', fields: { NUM: 1000 } } },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                    next: {
                      block: {
                        type: 'ript_print',
                        inputs: {
                          VALUE: {
                            block: { type: 'variables_get', fields: { VAR: { id: 'var_cuoc' } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 5. Maze (Robot Byte — 10 atomic blocks, right-hand wall follower passing all 4 maps)
  if (mode === 'maze') {
    return {
      variables: getSuggestedVariables(mode),
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 36,
            y: 28,
            next: {
              block: {
                type: 'controls_whileUntil',
                fields: { MODE: 'UNTIL' },
                inputs: {
                  BOOL: { block: { type: 'ript_maze_at_goal' } },
                  DO: {
                    block: {
                      type: 'controls_if',
                      extraState: { elseIfCount: 1, hasElse: true },
                      inputs: {
                        IF0: {
                          block: {
                            type: 'ript_maze_sensor',
                            fields: { DIR: 'co_duong_phai()' },
                          },
                        },
                        DO0: {
                          block: {
                            type: 'ript_maze_turn',
                            fields: { DIR: 're_phai()' },
                            next: {
                              block: { type: 'ript_maze_move' },
                            },
                          },
                        },
                        IF1: {
                          block: {
                            type: 'ript_maze_sensor',
                            fields: { DIR: 'co_duong_truoc()' },
                          },
                        },
                        DO1: {
                          block: { type: 'ript_maze_move' },
                        },
                        ELSE: {
                          block: {
                            type: 'ript_maze_turn',
                            fields: { DIR: 're_trai()' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 6. Bird (Drone Cú Đêm — 6 atomic blocks)
  if (mode === 'bird') {
    return {
      variables: getSuggestedVariables(mode),
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 36,
            y: 28,
            next: {
              block: {
                type: 'controls_if',
                extraState: { hasElse: true },
                inputs: {
                  IF0: {
                    block: {
                      type: 'logic_negate',
                      inputs: {
                        BOOL: { block: { type: 'ript_bird_has_data' } },
                      },
                    },
                  },
                  DO0: {
                    block: { type: 'ript_bird_fly', fields: { DEG: 90 } },
                  },
                  ELSE: {
                    block: { type: 'ript_bird_fly', fields: { DEG: 0 } },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 7. Turtle presets (Square / Hexagon / Star) using standard controls_repeat_ext
  if (mode === 'turtle_square' || mode === 'turtle_hexagon' || mode === 'turtle_star') {
    const cfg =
      mode === 'turtle_square'
        ? { times: 4, dist: 100, deg: 90 }
        : mode === 'turtle_hexagon'
          ? { times: 6, dist: 75, deg: 60 }
          : { times: 5, dist: 120, deg: 144 };
    return {
      variables: getSuggestedVariables(mode),
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'ript_program_start',
            x: 36,
            y: 28,
            next: {
              block: {
                type: 'controls_repeat_ext',
                inputs: {
                  TIMES: { block: { type: 'math_number', fields: { NUM: cfg.times } } },
                  DO: {
                    block: {
                      type: 'ript_turtle_forward',
                      fields: { DIST: cfg.dist },
                      next: {
                        block: {
                          type: 'ript_turtle_turn',
                          fields: { DIR: 'right', DEG: cfg.deg },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
  }

  // 8. Puzzle solution: 3 AIoT + 3 UDU properly grouped
  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'ript_puzzle_group',
          x: 28,
          y: 24,
          fields: { TRACK: 'AIoT' },
          inputs: {
            ITEMS: {
              block: {
                type: 'ript_puzzle_item',
                fields: { ITEM: 'AIoT:TEMP' },
                next: {
                  block: {
                    type: 'ript_puzzle_item',
                    fields: { ITEM: 'AIoT:IR' },
                    next: {
                      block: {
                        type: 'ript_puzzle_item',
                        fields: { ITEM: 'AIoT:LUX' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        {
          type: 'ript_puzzle_group',
          x: 28,
          y: 220,
          fields: { TRACK: 'UDU' },
          inputs: {
            ITEMS: {
              block: {
                type: 'ript_puzzle_item',
                fields: { ITEM: 'UDU:JSON' },
                next: {
                  block: {
                    type: 'ript_puzzle_item',
                    fields: { ITEM: 'UDU:STR' },
                    next: {
                      block: {
                        type: 'ript_puzzle_item',
                        fields: { ITEM: 'UDU:INT' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  };
}
