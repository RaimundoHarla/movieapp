'use client'

import { supabase } from '../lib/supabaseClient'
import { useState, useEffect, type CSSProperties } from 'react'

interface Filme {
  imdbID: string
  Title: string
  Year: string
  Poster: string
}

interface FilmeSalvo {
  id: number
  imdb_id: string
  title: string
  poster: string
  year: string
  rating: number
  created_at: string
}

export default function Home() {
  const [movies, setMovies] = useState<Filme[]>([])
  const [savedMovies, setSavedMovies] = useState<FilmeSalvo[]>([])
  const [termoBusca, setTermoBusca] = useState<string>('')
  const [inputBusca, setInputBusca] = useState<string>('')
  const [buscaFeita, setBuscaFeita] = useState(false)
  const [avaliacoes, setAvaliacoes] = useState<Record<string, number>>({})

  async function buscarFilmes(termo: string) {
    if (!termo.trim()) {
      setMovies([])
      return
    }

    try {
      const url = `https://www.omdbapi.com/?s=${encodeURIComponent(termo)}&apikey=19f09107`
      const resposta = await fetch(url)
      const dados = await resposta.json()

      if (dados.Search) {
        setMovies(dados.Search)
      } else {
        setMovies([])
      }
    } catch (erro) {
      console.error('Erro ao buscar filmes:', erro)
      setMovies([])
    }
  }

  async function carregarFilmesSalvos() {
    const { data, error } = await supabase
      .from('movies')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('ERRO AO CARREGAR SALVOS:', error)
      return
    }

    setSavedMovies((data as FilmeSalvo[]) || [])
  }

  async function salvarFilme(filme: Filme) {
  const nota = avaliacoes[filme.imdbID] || 0

  const { data, error } = await supabase
    .from('movies')
    .insert([
      {
        imdb_id: filme.imdbID,
        title: filme.Title,
        poster: filme.Poster,
        year: filme.Year,
        rating: nota
      }
    ])

  if (error) {
    console.error('ERRO AO SALVAR:', error.message)
    return
  }

  console.log('SALVO COM SUCESSO:', data)

  await carregarFilmesSalvos()
}

  async function deletarFilme(imdb_id: string) {
    const { error } = await supabase.from('movies').delete().eq('imdb_id', imdb_id)

    if (error) {
      console.error('DELETE:', error)
      return
    }

    await carregarFilmesSalvos()
  }

  useEffect(() => {
    carregarFilmesSalvos()
  }, [])

  useEffect(() => {
    buscarFilmes(termoBusca)
  }, [termoBusca])

  function handleBuscar(e: React.FormEvent) {
    e.preventDefault()
    setBuscaFeita(true)
    setTermoBusca(inputBusca.trim())
  }

  function avaliarFilme(id: string, nota: number) {
    setAvaliacoes((notasAnteriores) => ({
      ...notasAnteriores,
      [id]: nota
    }))
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.badge}>MovieApp</div>
          <h1 style={styles.title}>Catálogo de Filmes</h1>
          <p style={styles.subtitle}>
            Busque filmes, avalie com estrelas e salve sua lista no Supabase.
          </p>
        </header>

        <form onSubmit={handleBuscar} style={styles.form}>
          <input
            type="text"
            placeholder="Digite o nome de um filme..."
            value={inputBusca}
            onChange={(e) => setInputBusca(e.target.value)}
            style={styles.input}
          />
          <button type="submit" style={styles.searchButton}>
            Buscar
          </button>
        </form>

        <section style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Resultados da busca</h2>
            <span style={styles.sectionHint}>Clique nas estrelas e depois em Salvar</span>
          </div>

          <div style={styles.grid}>
            {movies.length > 0 ? (
              movies.map((filme) => {
                const notaAtual = avaliacoes[filme.imdbID] || 0

                return (
                  <article key={filme.imdbID + Math.random()} style={styles.card}>
                    <img
                      src={
                        filme.Poster !== 'N/A'
                          ? filme.Poster
                          : 'https://via.placeholder.com/300x450?text=Sem+Capa'
                      }
                      alt={`Capa de ${filme.Title}`}
                      style={styles.poster}
                    />

                    <div style={styles.cardBody}>
                      <h3 style={styles.movieTitle}>{filme.Title}</h3>
                      <p style={styles.year}>{filme.Year}</p>

                      <div style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map((estrela) => (
                          <span
                            key={estrela}
                            onClick={() => avaliarFilme(filme.imdbID, estrela)}
                            style={{
                              ...styles.star,
                              color: estrela <= notaAtual ? '#fbbf24' : '#d1d5db'
                            }}
                          >
                            ★
                          </span>
                        ))}
                      </div>

                      <button
                        onClick={() => salvarFilme(filme)}
                        type="button"
                        style={styles.saveButton}
                      >
                        Salvar filme
                      </button>
                    </div>
                  </article>
                )
              })
            ) : buscaFeita ? (
              <p style={styles.emptyState}>
                Nenhum filme encontrado para “{termoBusca}”. Tente outro nome.
              </p>
            ) : (
              <p style={styles.emptyState}>
                Faça uma busca para começar.
              </p>
            )}
          </div>
        </section>

        <section style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Meus filmes salvos</h2>
            <span style={styles.sectionHint}>
              Persistidos no Supabase
            </span>
          </div>

          <div style={styles.gridSaved}>
            {savedMovies.length > 0 ? (
              savedMovies.map((filme) => (
                <article key={filme.id} style={styles.savedCard}>
                  <img
                    src={
                      filme.poster && filme.poster !== 'N/A'
                        ? filme.poster
                        : 'https://via.placeholder.com/220x330?text=Sem+Capa'
                    }
                    alt={filme.title}
                    style={styles.savedPoster}
                  />

                  <div style={styles.cardBody}>
                    <h3 style={styles.movieTitle}>{filme.title}</h3>
                    <p style={styles.year}>{filme.year}</p>

                    <p style={styles.ratingText}>
                      Nota: <strong>{filme.rating || 0}/5</strong>
                    </p>

                    <button
                      onClick={() => deletarFilme(filme.imdb_id)}
                      type="button"
                      style={styles.deleteButton}
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p style={styles.emptyState}>
                Nenhum filme salvo ainda.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    width: '100%',
    margin: 0,
    background:
      'radial-gradient(circle at top, #f8fafc 0%, #eef2ff 45%, #ffffff 100%)',
    color: '#0f172a',
    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  },
  container: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '40px 20px 60px'
  },
  header: {
    textAlign: 'center',
    marginBottom: 32
  },
  badge: {
    display: 'inline-block',
    padding: '6px 12px',
    borderRadius: 999,
    backgroundColor: '#e0e7ff',
    color: '#3730a3',
    fontWeight: 700,
    fontSize: 12,
    marginBottom: 14,
    letterSpacing: 0.5,
    textTransform: 'uppercase'
  },
  title: {
    margin: 0,
    fontSize: 'clamp(2rem, 4vw, 3.4rem)',
    fontWeight: 800,
    letterSpacing: -0.04
  },
  subtitle: {
    margin: '12px auto 0',
    maxWidth: 700,
    fontSize: 16,
    color: '#475569',
    lineHeight: 1.6
  },
  form: {
    display: 'flex',
    gap: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 36,
    flexWrap: 'wrap'
  },
  input: {
    width: 'min(100%, 520px)',
    minWidth: 260,
    padding: '14px 16px',
    borderRadius: 14,
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 16,
    outline: 'none',
    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.05)'
  },
  searchButton: {
    padding: '14px 22px',
    borderRadius: 14,
    border: 'none',
    background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
    color: '#ffffff',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 10px 24px rgba(37, 99, 235, 0.25)'
  },
  section: {
    marginTop: 26
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'end',
    gap: 16,
    marginBottom: 18,
    flexWrap: 'wrap'
  },
  sectionTitle: {
    margin: 0,
    fontSize: 22,
    fontWeight: 800
  },
  sectionHint: {
    color: '#64748b',
    fontSize: 14
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: 20
  },
  gridSaved: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 20
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    border: '1px solid #e2e8f0',
    boxShadow: '0 14px 30px rgba(15, 23, 42, 0.08)',
    display: 'flex',
    flexDirection: 'column'
  },
  savedCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    border: '1px solid #e2e8f0',
    boxShadow: '0 14px 30px rgba(15, 23, 42, 0.08)',
    display: 'flex',
    flexDirection: 'column'
  },
  poster: {
    width: '100%',
    height: 360,
    objectFit: 'cover',
    backgroundColor: '#e2e8f0'
  },
  savedPoster: {
    width: '100%',
    height: 320,
    objectFit: 'cover',
    backgroundColor: '#e2e8f0'
  },
  cardBody: {
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    flex: 1
  },
  movieTitle: {
    margin: 0,
    fontSize: 17,
    fontWeight: 800,
    lineHeight: 1.35,
    color: '#0f172a'
  },
  year: {
    margin: 0,
    color: '#64748b',
    fontSize: 14
  },
  starsRow: {
    display: 'flex',
    gap: 6,
    alignItems: 'center'
  },
  star: {
    cursor: 'pointer',
    fontSize: 26,
    lineHeight: 1,
    userSelect: 'none'
  },
  saveButton: {
    marginTop: 6,
    padding: '10px 14px',
    border: 'none',
    borderRadius: 12,
    backgroundColor: '#16a34a',
    color: '#ffffff',
    fontWeight: 700,
    cursor: 'pointer'
  },
  deleteButton: {
    marginTop: 6,
    padding: '10px 14px',
    border: 'none',
    borderRadius: 12,
    backgroundColor: '#ef4444',
    color: '#ffffff',
    fontWeight: 700,
    cursor: 'pointer'
  },
  ratingText: {
    margin: 0,
    color: '#334155',
    fontSize: 14
  },
  emptyState: {
    margin: 0,
    padding: '18px 0',
    color: '#64748b',
    fontSize: 15,
    textAlign: 'center',
    width: '100%'
  }
}