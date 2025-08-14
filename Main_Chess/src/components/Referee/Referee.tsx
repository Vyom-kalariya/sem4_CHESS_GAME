import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { initialBoard } from "../../Constants";

import { Piece, Position } from "../../models";
import { Board } from "../../models/Board";
import { Pawn } from "../../models/Pawn";
import { Move } from "../../models/Move";
import { PieceType, TeamType } from "../../Types";
import Chessboard from "../Chessboard/Chessboard";
import "./Referee.css";

export default function Referee() {
  const [board, setBoard] = useState<Board>(initialBoard.clone());
  const [promotionPawn, setPromotionPawn] = useState<Piece>();
  const [modalMessage, setModalMessage] = useState("");
  const [Whole_game, setWhole_game] = useState<string>("");

  const modalRef = useRef<HTMLDivElement>(null);
  const endgameModalRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const { username, password } = location.state || {};

  function playMove(playedPiece: Piece, destination: Position): boolean {
    if (playedPiece.possibleMoves === undefined) return false;

    if (
      (playedPiece.team === TeamType.OUR && board.totalTurns % 2 !== 1) ||
      (playedPiece.team === TeamType.OPPONENT && board.totalTurns % 2 !== 0)
    ) return false;

    let playedMoveIsValid = false;

    const validMove = playedPiece.possibleMoves?.some((m) =>
      m.samePosition(destination)
    );

    if (!validMove) return false;

    const enPassantMove = isEnPassantMove(
      playedPiece.position,
      destination,
      playedPiece.type,
      playedPiece.team
    );

    setBoard(() => {
      const clonedBoard = board.clone();
      clonedBoard.totalTurns += 1;

      playedMoveIsValid = clonedBoard.playMove(
        enPassantMove,
        validMove,
        playedPiece,
        destination
      );

      if (playedMoveIsValid) {
        const move = new Move(
          playedPiece.team,
          playedPiece.type,
          playedPiece.position.clone(),
          destination.clone()
        );
        setWhole_game((prev) => prev + move.toMessage() + "\n");
      }

      checkForEndGame(clonedBoard);
      return clonedBoard;
    });

    let promotionRow = playedPiece.team === TeamType.OUR ? 7 : 0;

    if (destination.y === promotionRow && playedPiece.isPawn) {
      modalRef.current?.classList.remove("hidden");
      setPromotionPawn(() => {
        const clonedPlayedPiece = playedPiece.clone();
        clonedPlayedPiece.position = destination.clone();
        return clonedPlayedPiece;
      });
    }

    return playedMoveIsValid;
  }

  function isEnPassantMove(
    initialPosition: Position,
    desiredPosition: Position,
    type: PieceType,
    team: TeamType
  ) {
    const pawnDirection = team === TeamType.OUR ? 1 : -1;

    if (type === PieceType.PAWN) {
      if (
        (desiredPosition.x - initialPosition.x === -1 ||
          desiredPosition.x - initialPosition.x === 1) &&
        desiredPosition.y - initialPosition.y === pawnDirection
      ) {
        const piece = board.pieces.find(
          (p) =>
            p.position.x === desiredPosition.x &&
            p.position.y === desiredPosition.y - pawnDirection &&
            p.isPawn &&
            (p as Pawn).enPassant
        );
        if (piece) {
          return true;
        }
      }
    }

    return false;
  }

  function promotePawn(pieceType: PieceType) {
    if (promotionPawn === undefined) return;

    setBoard(() => {
      const clonedBoard = board.clone();
      clonedBoard.pieces = clonedBoard.pieces.reduce((results, piece) => {
        if (piece.samePiecePosition(promotionPawn)) {
          results.push(
            new Piece(piece.position.clone(), pieceType, piece.team, true)
          );
        } else {
          results.push(piece);
        }
        return results;
      }, [] as Piece[]);

      clonedBoard.calculateAllMoves();
      checkForEndGame(clonedBoard);

      return clonedBoard;
    });

    modalRef.current?.classList.add("hidden");
  }

  function promotionTeamType() {
    return promotionPawn?.team === TeamType.OUR ? "w" : "b";
  }

  function restartGame() {
    endgameModalRef.current?.classList.add("hidden");
    setBoard(initialBoard.clone());
  }

  function checkForEndGame(board: Board) {
    if (board.draw) {
      setModalMessage("It's a draw!");
      endgameModalRef.current?.classList.remove("hidden");
      sendGameToBackend();
    } else if (board.stalemate) {
      setModalMessage("It's a stalemate!");
      endgameModalRef.current?.classList.remove("hidden");
      sendGameToBackend();
    } else if (board.winningTeam !== undefined) {
      setModalMessage(
        `The winning team is ${
          board.winningTeam === TeamType.OUR ? "white" : "black"
        }!`
      );
      endgameModalRef.current?.classList.remove("hidden");
      sendGameToBackend();
    }
  }

  async function sendGameToBackend() {
    if (!username || !password) {
      console.error("Missing user info, can't send game.");
      return;
    }

    try {
      await fetch("http://localhost:8000/api/register/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username,
          password,
          game: Whole_game
        })
      });
      console.log("Final game sent successfully.");
    } catch (error) {
      console.error("Error sending game to backend:", error);
    }
  }

  return (
    <>
      <div className="modal hidden" ref={modalRef}>
        <div className="modal-body">
          <img
            alt="rook"
            onClick={() => promotePawn(PieceType.ROOK)}
            src={`/assets/images/rook_${promotionTeamType()}.png`}
          />
          <img
            alt="bishop"
            onClick={() => promotePawn(PieceType.BISHOP)}
            src={`/assets/images/bishop_${promotionTeamType()}.png`}
          />
          <img
            alt="knight"
            onClick={() => promotePawn(PieceType.KNIGHT)}
            src={`/assets/images/knight_${promotionTeamType()}.png`}
          />
          <img
            alt="queen"
            onClick={() => promotePawn(PieceType.QUEEN)}
            src={`/assets/images/queen_${promotionTeamType()}.png`}
          />
        </div>
      </div>
      <div className="modal hidden" ref={endgameModalRef}>
        <div className="modal-body">
          <div className="checkmate-body">
            <span>{modalMessage}</span>
            <button onClick={restartGame}>Play again</button>
          </div>
        </div>
      </div>
      <main>
        <Chessboard playMove={playMove} pieces={board.pieces} />
        <div className="information">
          <p>Total turns: {board.totalTurns}</p>
          <p>
            Current team:{" "}
            {board.currentTeam === TeamType.OPPONENT ? "black" : "white"}
          </p>
          <div className="moves">
            {board.moves.map((m, i) => (
              <p key={i}>{m.toMessage()}</p>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
