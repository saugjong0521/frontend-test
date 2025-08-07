'use client'

import React, { useCallback, useMemo, useState } from 'react'
import { createEditor, Descendant, Editor, Element as SlateElement, Transforms, Text, BaseEditor } from 'slate'
import { Slate, Editable, withReact, RenderElementProps, RenderLeafProps, ReactEditor } from 'slate-react'
import { withHistory } from 'slate-history'

// 타입 정의
type CustomElement = {
  type: 'paragraph' | 'heading-1' | 'heading-2' | 'heading-3' | 'bulleted-list' | 'numbered-list' | 'list-item' | 'blockquote' | 'code-block'
  children: CustomText[]
}

type CustomText = {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  code?: boolean
}

declare module 'slate' {
  interface CustomTypes {
    Editor: BaseEditor & ReactEditor
    Element: CustomElement
    Text: CustomText
  }
}

// 헬퍼 함수들
const TEXT_ALIGN_TYPES = ['left', 'center', 'right', 'justify']
const LIST_TYPES = ['numbered-list', 'bulleted-list']

const isBlockActive = (editor: Editor, format: string, blockType = 'type') => {
  const { selection } = editor
  if (!selection) return false

  const [match] = Array.from(
    Editor.nodes(editor, {
      at: Editor.unhangRange(editor, selection),
      match: n =>
        !Editor.isEditor(n) &&
        SlateElement.isElement(n) &&
        (n as any)[blockType] === format,
    })
  )

  return !!match
}

const isMarkActive = (editor: Editor, format: keyof Omit<CustomText, 'text'>) => {
  const marks = Editor.marks(editor)
  return marks ? marks[format] === true : false
}

const toggleBlock = (editor: Editor, format: string) => {
  const isActive = isBlockActive(editor, format)
  const isList = LIST_TYPES.includes(format)

  Transforms.unwrapNodes(editor, {
    match: n =>
      !Editor.isEditor(n) &&
      SlateElement.isElement(n) &&
      LIST_TYPES.includes((n as CustomElement).type),
    split: true,
  })

  const newProperties: Partial<SlateElement> = {
    type: isActive ? 'paragraph' : isList ? 'list-item' : (format as any),
  }

  Transforms.setNodes<SlateElement>(editor, newProperties)

  if (!isActive && isList) {
    const block = { type: format as any, children: [] }
    Transforms.wrapNodes(editor, block)
  }
}

const toggleMark = (editor: Editor, format: keyof Omit<CustomText, 'text'>) => {
  const isActive = isMarkActive(editor, format)

  if (isActive) {
    Editor.removeMark(editor, format)
  } else {
    Editor.addMark(editor, format, true)
  }
}

// 렌더링 컴포넌트들
const Element = ({ attributes, children, element }: RenderElementProps) => {
  const style = { textAlign: (element as any).align }
  
  switch (element.type) {
    case 'blockquote':
      return (
        <blockquote 
          style={{
            ...style,
            borderLeft: '4px solid #ddd',
            paddingLeft: '16px',
            marginLeft: '0',
            fontStyle: 'italic',
            color: '#666'
          }} 
          {...attributes}
        >
          {children}
        </blockquote>
      )
    case 'bulleted-list':
      return (
        <ul style={style} {...attributes}>
          {children}
        </ul>
      )
    case 'heading-1':
      return (
        <h1 style={{ ...style, fontSize: '2em', fontWeight: 'bold', margin: '0.5em 0' }} {...attributes}>
          {children}
        </h1>
      )
    case 'heading-2':
      return (
        <h2 style={{ ...style, fontSize: '1.5em', fontWeight: 'bold', margin: '0.5em 0' }} {...attributes}>
          {children}
        </h2>
      )
    case 'heading-3':
      return (
        <h3 style={{ ...style, fontSize: '1.2em', fontWeight: 'bold', margin: '0.5em 0' }} {...attributes}>
          {children}
        </h3>
      )
    case 'list-item':
      return (
        <li style={style} {...attributes}>
          {children}
        </li>
      )
    case 'numbered-list':
      return (
        <ol style={style} {...attributes}>
          {children}
        </ol>
      )
    case 'code-block':
      return (
        <pre 
          style={{
            ...style,
            background: '#f4f4f4',
            padding: '16px',
            borderRadius: '4px',
            fontFamily: 'Monaco, Consolas, monospace',
            fontSize: '14px',
            overflow: 'auto'
          }} 
          {...attributes}
        >
          <code>{children}</code>
        </pre>
      )
    default:
      return (
        <p style={style} {...attributes}>
          {children}
        </p>
      )
  }
}

const Leaf = ({ attributes, children, leaf }: RenderLeafProps) => {
  if (leaf.bold) {
    children = <strong>{children}</strong>
  }

  if (leaf.code) {
    children = (
      <code 
        style={{
          background: '#f4f4f4',
          padding: '2px 4px',
          borderRadius: '3px',
          fontFamily: 'Monaco, Consolas, monospace',
          fontSize: '14px'
        }}
      >
        {children}
      </code>
    )
  }

  if (leaf.italic) {
    children = <em>{children}</em>
  }

  if (leaf.underline) {
    children = <u>{children}</u>
  }

  return <span {...attributes}>{children}</span>
}

// 툴바 버튼 컴포넌트
interface ToolbarButtonProps {
  format: string
  icon: string
  isActive: boolean
  onMouseDown: (event: React.MouseEvent, format: string) => void
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ format, icon, isActive, onMouseDown }) => {
  return (
    <button
      className={`toolbar-button ${isActive ? 'active' : ''}`}
      onMouseDown={(event) => onMouseDown(event, format)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '32px',
        height: '32px',
        border: 'none',
        background: isActive ? '#007bff' : 'transparent',
        color: isActive ? 'white' : '#495057',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 'bold',
        transition: 'all 0.2s'
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          (e.target as HTMLButtonElement).style.background = '#e9ecef'
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          (e.target as HTMLButtonElement).style.background = 'transparent'
        }
      }}
    >
      {icon}
    </button>
  )
}

// 메인 에디터 컴포넌트
const SlateTextEditor: React.FC = () => {
  const editor = useMemo(() => withHistory(withReact(createEditor())), [])
  
  const [value, setValue] = useState<Descendant[]>([
    {
      type: 'paragraph',
      children: [{ text: '여기에 텍스트를 입력하세요...' }],
    },
  ])

  const renderElement = useCallback((props: RenderElementProps) => <Element {...props} />, [])
  const renderLeaf = useCallback((props: RenderLeafProps) => <Leaf {...props} />, [])

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!event.ctrlKey && !event.metaKey) {
      return
    }

    switch (event.key) {
      case 'b': {
        event.preventDefault()
        toggleMark(editor, 'bold')
        break
      }
      case 'i': {
        event.preventDefault()
        toggleMark(editor, 'italic')
        break
      }
      case 'u': {
        event.preventDefault()
        toggleMark(editor, 'underline')
        break
      }
      case '`': {
        event.preventDefault()
        toggleMark(editor, 'code')
        break
      }
    }
  }

  const handleToolbarMouseDown = (event: React.MouseEvent, format: string) => {
    event.preventDefault()
    
    const markFormats = ['bold', 'italic', 'underline', 'code']
    
    if (markFormats.includes(format)) {
      toggleMark(editor, format as keyof Omit<CustomText, 'text'>)
    } else {
      toggleBlock(editor, format)
    }
  }

  return (
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
      background: 'white',
      borderRadius: '8px',
      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
      overflow: 'hidden'
    }}>
      <Slate editor={editor} initialValue={value} onChange={setValue}>
        {/* 툴바 */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '12px 16px',
          background: '#f8f9fa',
          borderBottom: '1px solid #e9ecef',
          flexWrap: 'wrap'
        }}>
          <ToolbarButton
            format="bold"
            icon="B"
            isActive={isMarkActive(editor, 'bold')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="italic"
            icon="I"
            isActive={isMarkActive(editor, 'italic')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="underline"
            icon="U"
            isActive={isMarkActive(editor, 'underline')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="code"
            icon="<>"
            isActive={isMarkActive(editor, 'code')}
            onMouseDown={handleToolbarMouseDown}
          />
          
          <div style={{
            width: '1px',
            height: '24px',
            background: '#dee2e6',
            margin: '0 4px'
          }} />
          
          <ToolbarButton
            format="heading-1"
            icon="H1"
            isActive={isBlockActive(editor, 'heading-1')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="heading-2"
            icon="H2"
            isActive={isBlockActive(editor, 'heading-2')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="heading-3"
            icon="H3"
            isActive={isBlockActive(editor, 'heading-3')}
            onMouseDown={handleToolbarMouseDown}
          />
          
          <div style={{
            width: '1px',
            height: '24px',
            background: '#dee2e6',
            margin: '0 4px'
          }} />
          
          <ToolbarButton
            format="bulleted-list"
            icon="•"
            isActive={isBlockActive(editor, 'bulleted-list')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="numbered-list"
            icon="1."
            isActive={isBlockActive(editor, 'numbered-list')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="blockquote"
            icon="❝"
            isActive={isBlockActive(editor, 'blockquote')}
            onMouseDown={handleToolbarMouseDown}
          />
          <ToolbarButton
            format="code-block"
            icon="{ }"
            isActive={isBlockActive(editor, 'code-block')}
            onMouseDown={handleToolbarMouseDown}
          />
        </div>
        
        {/* 에디터 */}
        <Editable
          renderElement={renderElement}
          renderLeaf={renderLeaf}
          placeholder="여기에 텍스트를 입력하세요..."
          spellCheck
          autoFocus
          onKeyDown={handleKeyDown}
          style={{
            padding: '20px',
            minHeight: '400px',
            fontSize: '16px',
            lineHeight: '1.6',
            color: '#212529',
            outline: 'none'
          }}
        />
      </Slate>
    </div>
  )
}

export default SlateTextEditor